/**
 * Comptes et niveaux d'accès.
 * - public et bénévole : sans compte (consultation, inscription bénévole) ;
 * - artisan : crée son compte lui-même, actif après validation par un admin ;
 * - admin (organisateur) : pilote les foires, valide les artisans, leur envoie des formulaires.
 */
import { z } from "zod";
import { LANGS } from "./geo";

export const ROLES = ["admin", "artisan"] as const;
export type Role = (typeof ROLES)[number];

export const ACCOUNT_STATUSES = ["pending", "active", "suspended", "rejected"] as const;
export const AccountStatusSchema = z.enum(ACCOUNT_STATUSES);
export type AccountStatus = z.infer<typeof AccountStatusSchema>;

const email = z.string().trim().toLowerCase().email("Adresse e-mail invalide").max(120);
const phone = z
  .string()
  .trim()
  .regex(/^[+\d][\d\s.-]{8,19}$/, "Numéro de téléphone invalide (ex : 06 12 34 56 78)");

export const LoginInputSchema = z.object({
  email,
  password: z.string().min(1).max(200),
});
export type LoginInput = z.infer<typeof LoginInputSchema>;

export const ArtisanSignupInputSchema = z.object({
  email,
  password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères").max(200),
  name: z.string().trim().min(2, "Indiquez votre nom").max(80),
  business: z.string().trim().min(2, "Indiquez le nom de votre atelier").max(80),
  craft: z.string().trim().min(2, "Indiquez votre métier").max(80),
  town: z.string().trim().min(2, "Indiquez votre commune").max(80),
  phone,
});
export type ArtisanSignupInput = z.infer<typeof ArtisanSignupInputSchema>;

/** Compte tel que renvoyé par l'API : jamais le mot de passe ni son empreinte. */
export interface Account {
  id: string;
  email: string;
  role: Role;
  status: AccountStatus;
  name: string;
  business?: string;
  craft?: string;
  town?: string;
  phone?: string;
  createdAt: string;
}

export const SetAccountStatusInputSchema = z.object({
  status: z.enum(["active", "suspended"]),
});

export const ArtisanDecisionSchema = z.enum(["active", "rejected"]);
export type ArtisanDecision = z.infer<typeof ArtisanDecisionSchema>;

// ---------- Formulaires envoyés par l'admin aux artisans ----------

export const FORM_FIELD_TYPES = ["text", "long", "yesno", "number"] as const;
export const FormFieldTypeSchema = z.enum(FORM_FIELD_TYPES);
export type FormFieldType = z.infer<typeof FormFieldTypeSchema>;

export interface FormField {
  id: string;
  label: string;
  type: FormFieldType;
}

export const CreateFormInputSchema = z.object({
  title: z.string().trim().min(2, "Indiquez un titre").max(120),
  message: z.string().trim().max(2000).default(""),
  lang: z.enum(LANGS).optional(),
  fields: z
    .array(z.object({ label: z.string().trim().min(1).max(200), type: FormFieldTypeSchema }))
    .min(1, "Ajoutez au moins une question")
    .max(20),
  recipientIds: z.array(z.string().min(1)).min(1, "Choisissez au moins un artisan").max(500),
});
export type CreateFormInput = z.infer<typeof CreateFormInputSchema>;

export interface ArtisanForm {
  id: string;
  title: string;
  message: string;
  fields: FormField[];
  recipientIds: string[];
  createdAt: string;
}

export const FormAnswersInputSchema = z.object({
  answers: z.record(z.string(), z.string().max(2000)),
});
export type FormAnswersInput = z.infer<typeof FormAnswersInputSchema>;

export interface FormResponse {
  formId: string;
  artisanId: string;
  answers: Record<string, string>;
  submittedAt: string;
}

/** Vue admin d'un formulaire : destinataires et réponses reçues. */
export interface ArtisanFormWithResponses extends ArtisanForm {
  recipients: Pick<Account, "id" | "name" | "business" | "email">[];
  responses: FormResponse[];
}

/** Vue artisan d'un formulaire : sa réponse s'il en a donné une. */
export interface ArtisanInboxItem extends ArtisanForm {
  response?: FormResponse;
}

export interface FormEmailDelivery {
  sentRecipientIds: string[];
  failedRecipientIds: string[];
  failureReason?: "not_configured" | "provider_error";
}
