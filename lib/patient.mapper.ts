import {
  Patient,
  PatientStatus,
} from "@/types/patient";

export interface PatientRow {
  id: string;
  status: PatientStatus;

  first_name: string;
  middle_name: string;
  last_name: string;

  date_of_birth: string | null;

  gender: "male" | "female" | null;

  phone_number: string;
  email: string;
  address: string;

  preferred_language: string;
  nationality: string;
  religion: string;

  emergency_contact_name: string;
  emergency_contact_relationship: string;
  emergency_contact_phone: string;
}

export function patientRowToPatient(
  row: PatientRow
): Patient {
  return {
    id: row.id,
    status: row.status,

    firstName: row.first_name,
    middleName: row.middle_name,
    lastName: row.last_name,
    dateOfBirth: row.date_of_birth ?? "",
    gender: row.gender ?? "",

    phoneNumber: row.phone_number,
    email: row.email,
    address: row.address,

    preferredLanguage: row.preferred_language,
    nationality: row.nationality,
    religion: row.religion,

    emergencyContactName:
      row.emergency_contact_name,

    emergencyContactRelationship:
      row.emergency_contact_relationship,

    emergencyContactPhone:
      row.emergency_contact_phone,
  };
}

export function patientToRow(
  patient: Patient
) {
  return {
    status: patient.status,

    first_name: patient.firstName,
    middle_name: patient.middleName,
    last_name: patient.lastName,

    date_of_birth:
      patient.dateOfBirth || null,

    gender: patient.gender || null,

    phone_number: patient.phoneNumber,
    email: patient.email,
    address: patient.address,

    preferred_language:
      patient.preferredLanguage,

    nationality: patient.nationality,
    religion: patient.religion,

    emergency_contact_name:
      patient.emergencyContactName,

    emergency_contact_relationship:
      patient.emergencyContactRelationship,

    emergency_contact_phone:
      patient.emergencyContactPhone,
  };
}