import { z } from "zod";
import { MAHAYAG_BARANGAYS } from "@/lib/locations";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export const setupSchema = z.object({
  name: z.string().trim().min(2, "Full name is required."),
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  setupKey: z.string().trim().min(1, "Setup key is required."),
});

export const officerRegistrationSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required.").max(80),
  middleName: z.string().trim().max(80).optional().or(z.literal("")),
  lastName: z.string().trim().min(1, "Last name is required.").max(80),
  position: z.string().trim().max(120).optional().or(z.literal("")),
  employeeId: z.string().trim().min(2, "Employee ID is required.").max(50),
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export const adminOfficerSchema = z.object({
  name: z.string().trim().min(2, "Full name is required."),
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export const officerProfileSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required.").max(80),
  middleName: z.string().trim().max(80).optional().or(z.literal("")),
  lastName: z.string().trim().min(1, "Last name is required.").max(80),
  contactNumber: z.string().trim().max(40).optional().or(z.literal("")),
  address: z.string().trim().max(255).optional().or(z.literal("")),
  barangay: z.string().trim().max(120).optional().or(z.literal("")),
  municipality: z.string().trim().max(120).optional().or(z.literal("")),
  province: z.string().trim().max(120).optional().or(z.literal("")),
});

export const officerAccountSettingsSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  currentPassword: z.string().min(1, "Enter your current password."),
  newPassword: z.string().min(8, "New password must be at least 8 characters.").optional().or(z.literal("")),
  confirmPassword: z.string().optional().or(z.literal("")),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Category name is required."),
  description: z.string().trim().max(255).optional().or(z.literal("")),
});

export const beneficiarySchema = z.object({
  firstName: z.string().trim().min(2, "First name is required."),
  middleName: z.string().trim().max(80).optional().or(z.literal("")),
  lastName: z.string().trim().min(2, "Last name is required."),
  suffix: z.string().trim().max(20).optional().or(z.literal("")),
  sex: z.enum(["MALE", "FEMALE", "OTHER"]).optional().or(z.literal("")),
  dateOfBirth: z.string().trim().optional().or(z.literal("")),
  civilStatus: z.enum(["SINGLE", "MARRIED", "WIDOWED", "SEPARATED", "DIVORCED", "OTHERS"]).optional().or(z.literal("")),
  contactNumber: z.string().trim().max(40).optional().or(z.literal("")),
  email: z.string().trim().email("Enter a valid email.").optional().or(z.literal("")),
  address: z.string().trim().max(500).optional().or(z.literal("")),
  barangay: z.enum(MAHAYAG_BARANGAYS).optional().or(z.literal("")),
  province: z.string().trim().max(80).optional().or(z.literal("")),
  categoryId: z.string().trim().min(1, "Please choose a category."),
  assignedOfficerId: z.string().trim().optional().or(z.literal("")),
  remarks: z.string().trim().max(500).optional().or(z.literal("")),
});

const soloParentFamilyMemberSchema = z.object({
  name: z.string().trim().max(120),
  relationship: z.string().trim().max(80),
  age: z.string().trim().max(10),
  civilStatus: z.string().trim().max(40),
  educationalAttainment: z.string().trim().max(120),
  occupationMonthlyIncome: z.string().trim().max(160),
});

export const soloParentApplicationSchema = z.object({
  placeOfBirth: z.string().trim().max(160),
  highestEducationalAttainment: z.string().trim().max(160),
  occupation: z.string().trim().max(160),
  monthlyIncome: z.string().trim().max(40),
  totalMonthlyFamilyIncome: z.string().trim().max(40),
  mobileNumber: z.string().trim().max(40),
  contactNumber: z.string().trim().max(40),
  religion: z.string().trim().max(100),
  maritalStatus: z.enum(["SINGLE", "ANNULLED", "WIDOWED", "MARRIED", "SEPARATED"]),
  classification: z.string().trim().min(1, "Classification or circumstance is required.").max(500),
  incidenceDate: z.string().trim().max(20),
  needsProblems: z.string().trim().max(2000),
  familyResources: z.string().trim().max(2000),
  familyComposition: z.array(soloParentFamilyMemberSchema).max(8),
  submittedRequirements: z.string().trim().max(1000),
  idNumber: z.string().trim().max(100),
  povertyThreshold: z.enum(["ABOVE", "BELOW"]),
  dateIssued: z.string().trim().max(20),
  expiryDate: z.string().trim().max(20),
  interviewedAssessedBy: z.string().trim().max(160),
  assessmentDate: z.string().trim().max(20),
  applicantSignatureName: z.string().trim().max(160),
  signatureDate: z.string().trim().max(20),
});
