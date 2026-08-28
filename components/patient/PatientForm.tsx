"use client";

import {
  forwardRef,
  InputHTMLAttributes,
  SelectHTMLAttributes,
  useEffect,
  useRef,
  useState,
} from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  ArrowLeft,
  ChevronDown,
  Mars,
  Venus,
  UserRound,
} from "lucide-react";

import {
  patientSchema,
  PatientFormData,
} from "@/schemas/patient.schema";

import { supabase } from "@/lib/supabase";
import { patientToRow } from "@/lib/patient.mapper";
import { usePatientSession } from "@/hooks/usePatientSession";
import { Patient } from "@/types/patient";

const emptyPatientFormValues: PatientFormData = {
  firstName: "",
  middleName: "",
  lastName: "",
  dateOfBirth: "",
  gender: undefined as unknown as PatientFormData["gender"],
  phoneNumber: "",
  email: "",
  address: "",
  preferredLanguage: "",
  nationality: "",
  religion: "",
  emergencyContactName: "",
  emergencyContactRelationship: "",
  emergencyContactPhone: "",
};

export function PatientForm() {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoadingSession, setIsLoadingSession] =
    useState(true);

  const {
    patientId,
    savePatientId,
    clearPatientId,
    isReady,
  } = usePatientSession();

  const patientIdRef = useRef<string | null>(null);

  const submittedRef = useRef(false);

  const saveTimerRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);

  const setupStartedRef = useRef(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PatientFormData>({
    resolver: zodResolver(patientSchema),
    mode: "onBlur",
    defaultValues: emptyPatientFormValues,
  });

  const gender = watch("gender");
  const formValues = watch();

  useEffect(() => {
    if (!isReady) {
      return;
    }

    if (setupStartedRef.current) {
      return;
    }

    setupStartedRef.current = true;

    async function setupPatient() {

      if (patientId) {
        const { data, error } = await supabase
          .from("patients")
          .select("*")
          .eq("id", patientId)
          .maybeSingle();

        if (data && !error) {
          patientIdRef.current = patientId;

          if (data.status === "submitted") {
            submittedRef.current = true;
            setIsSubmitted(true);
            setIsLoadingSession(false);
            return;
          }

          reset({
            firstName: data.first_name ?? "",
            middleName: data.middle_name ?? "",
            lastName: data.last_name ?? "",
            dateOfBirth: data.date_of_birth ?? "",
            gender: data.gender ?? undefined,
            phoneNumber: data.phone_number ?? "",
            email: data.email ?? "",
            address: data.address ?? "",
            preferredLanguage:
              data.preferred_language ?? "",
            nationality: data.nationality ?? "",
            religion: data.religion ?? "",
            emergencyContactName:
              data.emergency_contact_name ?? "",
            emergencyContactRelationship:
              data.emergency_contact_relationship ?? "",
            emergencyContactPhone:
              data.emergency_contact_phone ?? "",
          });

          const { error: statusError } = await supabase
            .from("patients")
            .update({
              status: "active",
            })
            .eq("id", patientId);

          if (statusError) {
            console.error(
              "Failed to set patient active:",
              statusError
            );
          }

          setIsLoadingSession(false);

          return;
        }

        console.warn(
          "Existing patient session not found. Creating a new patient."
        );
      }

      const { data, error } = await supabase
        .from("patients")
        .insert({
          status: "active",
        })
        .select("id")
        .single();

      if (error) {
        console.error(
          "Cannot create patient:",
          error
        );

        setIsLoadingSession(false);
        return;
      }

      if (data) {
        patientIdRef.current = data.id;

        savePatientId(data.id);

        setIsLoadingSession(false);
      }
    }

    setupPatient();
  }, [
    isReady,
    patientId,
    reset,
    savePatientId,
  ]);

  useEffect(() => {

    if (isLoadingSession) {
      return;
    }

    if (!patientIdRef.current) {
      return;
    }

    if (submittedRef.current) {
      return;
    }

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(async () => {
      const id = patientIdRef.current;

      if (!id || submittedRef.current) {
        return;
      }

      const patient: Patient = {
        id,
        status: "active",

        firstName: formValues.firstName ?? "",
        middleName: formValues.middleName ?? "",
        lastName: formValues.lastName ?? "",
        dateOfBirth: formValues.dateOfBirth ?? "",
        gender: formValues.gender ?? "",

        phoneNumber: formValues.phoneNumber ?? "",
        email: formValues.email ?? "",
        address: formValues.address ?? "",

        preferredLanguage:
          formValues.preferredLanguage ?? "",
        nationality: formValues.nationality ?? "",
        religion: formValues.religion ?? "",

        emergencyContactName:
          formValues.emergencyContactName ?? "",

        emergencyContactRelationship:
          formValues.emergencyContactRelationship ?? "",

        emergencyContactPhone:
          formValues.emergencyContactPhone ?? "",
      };

      const { error } = await supabase
        .from("patients")
        .update(patientToRow(patient))
        .eq("id", id);

      if (error) {
        console.error(
          "Realtime auto-save failed:",
          error
        );
      }
    }, 500);

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [
    formValues,
    isLoadingSession,
  ]);

  const onSubmit = async (
    data: PatientFormData
  ) => {
    const id = patientIdRef.current;

    if (!id) {
      console.error("Patient session not ready");
      return;
    }

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    const patient: Patient = {
      id,
      status: "submitted",

      firstName: data.firstName,
      middleName: data.middleName ?? "",
      lastName: data.lastName,
      dateOfBirth: data.dateOfBirth,
      gender: data.gender ?? "",

      phoneNumber: data.phoneNumber,
      email: data.email,
      address: data.address,

      preferredLanguage:
        data.preferredLanguage,
      nationality: data.nationality,
      religion: data.religion,

      emergencyContactName:
        data.emergencyContactName ?? "",

      emergencyContactRelationship:
        data.emergencyContactRelationship ?? "",

      emergencyContactPhone:
        data.emergencyContactPhone ?? "",
    };

    const { error } = await supabase
      .from("patients")
      .update(patientToRow(patient))
      .eq("id", id);

    if (error) {
      console.error("Submit failed:", error);

      alert(
        "Unable to submit the form. Please try again."
      );

      return;
    }

    submittedRef.current = true;

    setIsSubmitted(true);
  };

  const handleEditAgain = async () => {
    const id = patientIdRef.current;

    if (!id) {
      return;
    }

    submittedRef.current = false;

    const { error } = await supabase
      .from("patients")
      .update({
        status: "active",
      })
      .eq("id", id);

    if (error) {
      console.error(
        "Failed to reopen form for edit:",
        error
      );
    }

    setIsSubmitted(false);
  };

  const startNewPatientSession = () => {
    submittedRef.current = false;
    patientIdRef.current = null;

    setupStartedRef.current = false;

    setIsSubmitted(false);
    setIsLoadingSession(true);

    reset(emptyPatientFormValues);

    clearPatientId();
  };

  const handleAddNew = () => {
    startNewPatientSession();
  };

  const handleLogout = async () => {
    const id = patientIdRef.current;

    if (id) {
      const { error } = await supabase
        .from("patients")
        .update({
          status: "inactive",
        })
        .eq("id", id);

      if (error) {
        console.error(
          "Failed to log out patient:",
          error
        );
      }
    }

    startNewPatientSession();
  };

  useEffect(() => {
    return () => {
      const id = patientIdRef.current;

      if (!id || submittedRef.current) {
        return;
      }

      supabase
        .from("patients")
        .update({
          status: "inactive",
        })
        .eq("id", id)
        .then(({ error }) => {
          if (error) {
            console.error(
              "Failed to set patient inactive:",
              error
            );
          }
        });
    };
  }, []);

  if (!isReady || isLoadingSession) {
    return (
      <main className="flex min-h-screen justify-center bg-slate-100">
        <div className="flex min-h-screen w-full max-w-md items-center justify-center bg-white shadow-xl">
          <p className="text-sm text-slate-500">
            Loading patient form...
          </p>
        </div>
      </main>
    );
  }

  if (isSubmitted) {
    return (
      <main className="flex min-h-screen justify-center bg-slate-100">
        <div className="flex min-h-screen w-full max-w-md flex-col items-center justify-center bg-white px-8 text-center shadow-xl">
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-4xl">
            ✓
          </div>

          <h1 className="text-xl font-semibold text-slate-800">
            Form Submitted
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            Your personal information has been successfully submitted.
          </p>

          <p className="mt-4 text-sm font-medium text-green-600">
            Status: Submitted
          </p>

          <div className="mt-8 w-full space-y-3">
            <button
              type="button"
              onClick={handleAddNew}
              className="w-full rounded-lg bg-blue-700 py-3 text-sm font-medium text-white shadow-md transition hover:bg-blue-800 active:scale-[0.99]"
            >
              Add New Patient
            </button>

            <button
              type="button"
              onClick={handleEditAgain}
              className="w-full rounded-lg border border-blue-700 py-3 text-sm font-medium text-blue-700 transition hover:bg-blue-50 active:scale-[0.99]"
            >
              Edit Information
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full rounded-lg border border-slate-300 py-3 text-sm font-medium text-slate-500 transition hover:bg-slate-50 active:scale-[0.99]"
            >
              Log Out
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen justify-center bg-slate-100">
      <div className="min-h-screen w-full max-w-md bg-white shadow-xl">
        {/* Header */}
        <header className="relative h-36 rounded-b-lg bg-[#1A59C2] text-white shadow-md">
          <button
            type="button"
            className="absolute left-5 top-8"
            aria-label="Go back"
          >
            <ArrowLeft size={25} />
          </button>

          <h1 className="pt-8 text-center text-lg font-semibold">
            Personal Information
          </h1>

          <div className="absolute -bottom-8 left-1/2 flex h-20 w-20 -translate-x-1/2 items-center justify-center rounded-full bg-[#FFFFFF] shadow-md">
            <UserRound
              size={50}
              className="text-[#C1C1C1]"
            />
          </div>
        </header>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="px-8 pb-8 pt-14 text-[#1E1E1E]"
        >
          <section className="space-y-5">
            <InputField
              label="First name"
              error={errors.firstName?.message}
              {...register("firstName")}
            />

            <InputField
              label="Middle name"
              error={errors.middleName?.message}
              {...register("middleName")}
            />

            <InputField
              label="Last name"
              error={errors.lastName?.message}
              {...register("lastName")}
            />

            {/* Date of Birth */}
            <div>
              <label className="text-xs text-[#5A5A5A]">
                Date of Birth
              </label>

              <div
                className={`flex items-center border-b ${
                  errors.dateOfBirth
                    ? "border-[#FF0000]"
                    : "border-[#1A59C2]"
                }`}
              >
                <input
                  type="date"
                  {...register("dateOfBirth")}
                  className="w-full bg-transparent py-1 text-sm text-[#1E1E1E] outline-none"
                />

              </div>

              <ErrorMessage
                message={errors.dateOfBirth?.message}
              />
            </div>

            {/* Gender */}
            <div>
              <p className="mb-3 text-sm text-[#5A5A5A]">
                Gender
              </p>

              <div className="grid grid-cols-2 gap-6">
                <GenderButton
                  label="Male"
                  icon={<Mars size={20} />}
                  active={gender === "male"}
                  onClick={() =>
                    setValue("gender", "male", {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  }
                />

                <GenderButton
                  label="Female"
                  icon={<Venus size={20} />}
                  active={gender === "female"}
                  onClick={() =>
                    setValue("gender", "female", {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  }
                />
              </div>

              <ErrorMessage
                message={errors.gender?.message}
              />
            </div>

            <div className="grid grid-cols-2 gap-6">
              <SelectField
                label="Nationality"
                error={errors.nationality?.message}
                options={[
                  "Thai",
                  "Chinese",
                  "Japanese",
                  "Korean",
                  "American",
                  "Other"
                ]}
                {...register("nationality")}
              />

              <SelectField
                label="Religion"
                error={errors.religion?.message}
                options={[
                  "Buddhism",
                  "Christianity",
                  "Islam",
                  "Hinduism",
                  "Other",
                ]}
                {...register("religion")}
              />
            </div>

            <SelectField
              label="Preferred Language"
              error={
                errors.preferredLanguage?.message
              }
              options={[
                "Thai",
                "English",
                "Japanese",
                "Chinese",
                "Other",
              ]}
              {...register("preferredLanguage")}
            />

            <InputField
              label="Phone Number"
              type="tel"
              error={errors.phoneNumber?.message}
              {...register("phoneNumber")}
            />

            <InputField
              label="Email"
              type="email"
              error={errors.email?.message}
              {...register("email")}
            />

            <InputField
              label="Address"
              error={errors.address?.message}
              {...register("address")}
            />
          </section>

          {/* Emergency Contact */}
          <section className="mt-7">
            <h2 className="mb-5 text-sm font-medium text-[#5A5A5A]">
              Emergency Contact{" "}
              <span className="text-[#5A5A5A]">
                (Optional)
              </span>
            </h2>

            <div className="space-y-5">
              <InputField
                label="Name"
                error={
                  errors.emergencyContactName?.message
                }
                {...register("emergencyContactName")}
              />

              <SelectField
                label="Relationship"
                error={
                  errors.emergencyContactRelationship
                    ?.message
                }
                options={[
                  "Parent",
                  "Sibling",
                  "Spouse",
                  "Child",
                  "Friend",
                  "Other",
                ]}
                {...register(
                  "emergencyContactRelationship"
                )}
              />

              <InputField
                label="Phone Number"
                type="tel"
                error={
                  errors.emergencyContactPhone?.message
                }
                {...register("emergencyContactPhone")}
              />
            </div>
          </section>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-8 w-full rounded-lg bg-[#1A59C2] py-3 text-sm font-medium text-white shadow-md transition hover:bg-[#154ba7] disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.99]"
          >
            {isSubmitting ? "Saving..." : "Save"}
          </button>
        </form>
      </div>
    </main>
  );
}

interface InputFieldProps
  extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

const InputField = forwardRef<
  HTMLInputElement,
  InputFieldProps
>(({ label, error, type = "text", ...props }, ref) => {
  return (
    <div>
      <label className="text-xs text-[#5A5A5A]">
        {label}
      </label>

      <input
        ref={ref}
        type={type}
        {...props}
        className={`w-full border-b bg-transparent py-1 text-sm outline-none transition ${
          error
            ? "border-[#FF0000]"
            : "border-[#1A59C2]"
        }`}
      />

      <ErrorMessage message={error} />
    </div>
  );
});

InputField.displayName = "InputField";

interface SelectFieldProps
  extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  options: string[];
}

const SelectField = forwardRef<
  HTMLSelectElement,
  SelectFieldProps
>(({ label, error, options, ...props }, ref) => {
  return (
    <div>
      <label className="text-xs text-[#5A5A5A]">
        {label}
      </label>

      <div
        className={`relative border-b ${
          error
            ? "border-[#FF0000]"
            : "border-[#1A59C2]"
        }`}
      >
        <select
          ref={ref}
          {...props}
          className="w-full appearance-none bg-transparent py-1 text-sm outline-none"
        >
          <option value="">Select</option>

          {options.map((option) => (
            <option
              key={option}
              value={option}
            >
              {option}
            </option>
          ))}
        </select>

        <ChevronDown
          size={16}
          className="pointer-events-none absolute right-0 top-1 text-[#5A5A5A]"
        />
      </div>

      <ErrorMessage message={error} />
    </div>
  );
});

SelectField.displayName = "SelectField";

interface GenderButtonProps {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
}

function GenderButton({
  label,
  icon,
  active,
  onClick,
}: GenderButtonProps) {
  return (
    <div className="text-center">
      <button
        type="button"
        onClick={onClick}
        className={`flex w-full items-center justify-center gap-2 rounded-lg border py-1.5 transition ${
          active
            ? "border-[#123E88] bg-[#1A59C2] text-white"
            : "border-[#123E88] bg-white text-[#123E88]"
        }`}
      >
        {icon}
      </button>

      <span className="mt-1 block text-xs text-[#123E88]">  
        {label}
      </span>
    </div>
  );
}

function ErrorMessage({
  message,
}: {
  message?: string;
}) {
  if (!message) {
    return null;
  }

  return (
    <p className="mt-1 text-xs text-[#FF0000]">
      {message}
    </p>
  );
}