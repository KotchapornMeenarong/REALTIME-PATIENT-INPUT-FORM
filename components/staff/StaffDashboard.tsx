"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ArrowLeft,
  CircleCheck,
  CircleEllipsis,
  CircleX,
  ChevronDown,
  ChevronUp,
  Search,
} from "lucide-react";

import { Patient } from "@/types/patient";
import {
  PatientRow,
  patientRowToPatient,
} from "@/lib/patient.mapper";
import { supabase } from "@/lib/supabase";

export function StaffDashboard() {
  const [search, setSearch] = useState("");
  const [patients, setPatients] =
    useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);

  const [
    expandedPatientId,
    setExpandedPatientId,
  ] = useState<string | null>(null);

  const loadPatients = async () => {
    const { data, error } = await supabase
      .from("patients")
      .select("*")
      .order("updated_at", {
        ascending: false,
      });

    if (error) {
      console.error(
        "Failed to load patients:",
        error
      );
      setLoading(false);
      return;
    }

    const mappedPatients = (
      (data ?? []) as PatientRow[]
    ).map(patientRowToPatient);

    setPatients(mappedPatients);
    setLoading(false);
  };

  useEffect(() => {
    loadPatients();

    const channel = supabase
      .channel("staff-patients-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "patients",
        },
        () => {
          loadPatients();
        }
      )
      .subscribe((status, error) => {
        if (
          status === "CHANNEL_ERROR" ||
          status === "TIMED_OUT"
        ) {
          console.error(
            "Realtime subscription error:",
            status,
            error
          );
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const filteredPatients = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    if (!keyword) {
      return patients;
    }

    return patients.filter((patient) => {
      const fullName = [
        patient.firstName,
        patient.middleName,
        patient.lastName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return fullName.includes(keyword);
    });
  }, [patients, search]);

  const togglePatient = (patientId: string) => {
    setExpandedPatientId((currentId) =>
      currentId === patientId
        ? null
        : patientId
    );
  };

  return (
    <main className="flex min-h-screen justify-center bg-slate-100">
      <div className="min-h-screen w-full max-w-md bg-white shadow-xl">
        {/* Header */}
        <header className="relative h-26 rounded-b-lg bg-[#1A59C2] text-white shadow-md">
          <button
            type="button"
            className="absolute left-5 top-8"
            aria-label="Go back"
          >
            <ArrowLeft size={25} />
          </button>

          <h1 className="pt-8 text-center text-lg font-semibold">
            Patient Information
          </h1>
        </header>

        <div className="p-4">
          {/* Search */}
          <div className="relative mb-4">
            <Search
              size={20}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#123E88]"
            />

            <input
              type="text"
              placeholder="Patient Name"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              className="w-full rounded-md border border-[#123E88] py-2 pl-10 pr-3 text-sm text-[#1E1E1E] outline-none shadow-md transition"
            />
          </div>

          {/* Loading */}
          {loading && (
            <div className="py-10 text-center text-sm text-[#5A5A5A]">
              Loading patients...
            </div>
          )}

          {/* Patient List */}
          {!loading && (
            <div className="space-y-2">
              {filteredPatients.map((patient) => {
                const isExpanded =
                  expandedPatientId === patient.id;

                return (
                  <article
                    key={patient.id}
                    className="overflow-hidden rounded-md border border-blue-200"
                  >
                    {/* Patient Row */}
                    <button
                      type="button"
                      onClick={() =>
                        togglePatient(patient.id)
                      }
                      className="flex w-full items-center justify-between px-4 py-3 text-left text-sm transition hover:bg-slate-50"
                    >
                      <div className="flex items-center gap-3">
                        <PatientStatusIcon
                          status={patient.status}
                        />

                        <span className="font-medium text-[#1E1E1E]">
                          {patient.firstName ||
                          patient.lastName
                            ? `${patient.firstName} ${patient.lastName}`.trim()
                            : "Unnamed Patient"}
                        </span>
                      </div>

                      {isExpanded ? (
                        <ChevronUp
                          size={22}
                          className="text-[#5A5A5A]"
                        />
                      ) : (
                        <ChevronDown
                          size={22}
                          className="text-[#5A5A5A]"
                        />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="border-t border-blue-100 px-8 py-5">
                        <div className="grid grid-cols-2 gap-x-8 gap-y-5">
                          <DetailField
                            label="Date of Birth"
                            value={patient.dateOfBirth}
                          />

                          <DetailField
                            label="Gender"
                            value={capitalize(
                              patient.gender
                            )}
                          />

                          <DetailField
                            label="Nationality"
                            value={patient.nationality}
                          />

                          <DetailField
                            label="Religion"
                            value={patient.religion}
                          />
                        </div>

                        <div className="mt-5 space-y-5">
                          <DetailField
                            label="Preferred Language"
                            value={
                              patient.preferredLanguage
                            }
                          />

                          <DetailField
                            label="Phone Number"
                            value={patient.phoneNumber}
                          />

                          <DetailField
                            label="Email"
                            value={patient.email}
                          />

                          <DetailField
                            label="Address"
                            value={patient.address}
                          />
                        </div>

                        <div className="mt-8">
                          <h3 className="mb-5 text-xs font-medium text-[#5A5A5A]">
                            Emergency Contact{" "}
                            <span className="text-[#5A5A5A]">
                              (Optional)
                            </span>
                          </h3>

                          <div className="space-y-5">
                            <DetailField
                              label="Name"
                              value={
                                patient.emergencyContactName
                              }
                            />

                            <DetailField
                              label="Relationship"
                              value={
                                patient.emergencyContactRelationship
                              }
                            />

                            <DetailField
                              label="Phone Number"
                              value={
                                patient.emergencyContactPhone
                              }
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}

              {filteredPatients.length === 0 && (
                <div className="py-10 text-center text-sm text-[#5A5A5A]">
                  No patients found
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

function PatientStatusIcon({
  status,
}: {
  status: Patient["status"];
}) {
  if (status === "submitted") {
    return (
      <CircleCheck
        size={15}
        className="text-[#7AFF00]"
      />
    );
  }

  if (status === "active") {
    return (
      <CircleEllipsis
        size={15}
        className="text-[#ffc800ff]"
      />
    );
  }

  return (
    <CircleX
      size={15}
      className="text-[#B3B3B3]"
    />
  );
}

function DetailField({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="mb-1 text-[10px] text-[#5A5A5A]">
        {label}
      </p>

      <div className="min-h-5 border-b border-slate-200 pb-1 text-xs text-[#1E1E1E]">
        {value || "-"}
      </div>
    </div>
  );
}

function capitalize(value: string) {
  if (!value) {
    return "-";
  }

  return (
    value.charAt(0).toUpperCase() +
    value.slice(1)
  );
}