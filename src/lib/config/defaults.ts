/**
 * Starting values written to the database by the seed script, and the
 * fallback shown if the settings document is ever missing. After seeding,
 * the owner changes all of this from the dashboard; nothing else in the app
 * should repeat these values.
 */
import type { Availability, ProductStatus } from "../domain/types";

export const DEFAULT_PUBLIC_SETTINGS = {
  businessName: "Tebenom Foods",
  tagline: "Pepper by the kilogram, for home and trade.",
  description:
    "We sell fresh red pepper and dehydrated habanero pepper in Calabar, from 1 kg for a household to large orders for restaurants, food vendors, retailers and wholesalers.",
  flavourNote:
    "Our dehydrated habanero pepper is particularly hot and full of flavour, and much hotter than ordinary pepper. If you are new to it, start with a small amount and add more to taste.",
  paymentInstructions: "",
  location: "Calabar, Cross River State, Nigeria",
  phone: "",
  whatsapp: "",
  email: "",
  logo: null,
  heroImage: null,
} as const;

export interface InitialProduct {
  id: string;
  name: string;
  description: string;
  unitPrice: number;
  unit: string;
  minQuantity: number;
  availability: Availability;
  status: ProductStatus;
  sortOrder: number;
}

/** Initial catalogue. Prices are starting values only; the owner updates them. */
export const INITIAL_PRODUCTS: readonly InitialProduct[] = [
  {
    id: "fresh-red-pepper",
    name: "Fresh red pepper",
    description:
      "Fresh red pepper sold by the kilogram. Order from 1 kg for home cooking, or in larger quantities for a restaurant, food business or resale.",
    unitPrice: 4000,
    unit: "kg",
    minQuantity: 1,
    availability: "AVAILABLE",
    status: "ACTIVE",
    sortOrder: 1,
  },
  {
    id: "dehydrated-habanero-pepper",
    name: "Dehydrated habanero pepper",
    description:
      "Dried habanero pepper. It is particularly hot and full of flavour, far hotter than ordinary pepper, so use less of it than you would of everyday pepper.",
    unitPrice: 5500,
    unit: "kg",
    minQuantity: 1,
    availability: "AVAILABLE",
    status: "ACTIVE",
    sortOrder: 2,
  },
];
