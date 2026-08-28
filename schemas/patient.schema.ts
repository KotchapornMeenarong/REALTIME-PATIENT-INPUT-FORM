import { z } from "zod";

const phoneRegex = /^[0-9+\-\s()]{8,20}$/;

export const patientSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(1, "First name is required"),

    middleName: z.string().trim(),

    lastName: z
      .string()
      .trim()
      .min(1, "Last name is required"),

    dateOfBirth: z
      .string()
      .min(1, "Date of birth is required"),

    gender: z
      .enum(["male", "female"], {
        message: "Please select a gender",
      }),

    phoneNumber: z
      .string()
      .trim()
      .min(1, "Phone number is required")
      .regex(phoneRegex, "Please enter a valid phone number"),

    email: z
      .string()
      .trim()
      .min(1, "Email is required")
      .email("Please enter a valid email address"),

    address: z
      .string()
      .trim()
      .min(1, "Address is required"),

    preferredLanguage: z
      .string()
      .min(1, "Please select a preferred language"),

    nationality: z
      .string()
      .min(1, "Please select a nationality"),

    religion: z.string(),

    emergencyContactName: z.string().trim(),

    emergencyContactRelationship: z.string(),

    emergencyContactPhone: z.string().trim(),
  })
  .superRefine((data, ctx) => {
    const hasEmergencyContact =
      data.emergencyContactName ||
      data.emergencyContactRelationship ||
      data.emergencyContactPhone;

    if (!hasEmergencyContact) {
      return;
    }

    if (!data.emergencyContactName) {
      ctx.addIssue({
        code: "custom",
        path: ["emergencyContactName"],
        message: "Emergency contact name is required",
      });
    }

    if (!data.emergencyContactRelationship) {
      ctx.addIssue({
        code: "custom",
        path: ["emergencyContactRelationship"],
        message: "Please select a relationship",
      });
    }

    if (!data.emergencyContactPhone) {
      ctx.addIssue({
        code: "custom",
        path: ["emergencyContactPhone"],
        message: "Emergency contact phone number is required",
      });
    } else if (!phoneRegex.test(data.emergencyContactPhone)) {
      ctx.addIssue({
        code: "custom",
        path: ["emergencyContactPhone"],
        message: "Please enter a valid phone number",
      });
    }
  });

export type PatientFormData = z.infer<typeof patientSchema>;