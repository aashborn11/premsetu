// Which state a known town is in, so a family that writes "Meerut" is not asked for Uttar Pradesh as well.
// Kept beside lib/astro/cities.ts: tests/unit/start.test.ts fails when a town there has no state here.
import type { STATES } from "./fields";

type State = (typeof STATES)[number];
const BY_STATE: Partial<Record<State, string>> = {
  "Andaman and Nicobar Islands": "Port Blair",
  "Andhra Pradesh": "Guntur, Nellore, Tirupati, Vijayawada, Visakhapatnam",
  "Arunachal Pradesh": "Itanagar",
  Assam: "Dibrugarh, Guwahati, Silchar",
  Bihar: "Gaya, Muzaffarpur, Patna",
  Chandigarh: "Chandigarh",
  Chhattisgarh: "Bilaspur, Raipur",
  Delhi: "Delhi",
  Goa: "Margao, Panaji",
  Gujarat: "Ahmedabad, Gandhinagar, Rajkot, Surat, Vadodara",
  Haryana: "Faridabad, Gurugram, Hisar, Karnal, Panipat, Rohtak",
  "Himachal Pradesh": "Shimla",
  "Jammu and Kashmir": "Jammu, Srinagar",
  Jharkhand: "Dhanbad, Jamshedpur, Ranchi",
  Karnataka: "Belagavi, Bengaluru, Hubballi, Mangaluru, Mysuru",
  Kerala: "Kochi, Kozhikode, Thiruvananthapuram, Thrissur",
  Ladakh: "Leh",
  "Madhya Pradesh": "Bhopal, Gwalior, Indore, Jabalpur, Rewa, Ujjain",
  Maharashtra: "Chhatrapati Sambhajinagar, Kolhapur, Mumbai, Nagpur, Nashik, Pune, Solapur, Thane",
  Manipur: "Imphal",
  Meghalaya: "Shillong",
  Mizoram: "Aizawl",
  Nagaland: "Kohima",
  Odisha: "Bhubaneswar, Cuttack, Puri, Rourkela, Sambalpur",
  Puducherry: "Puducherry",
  Punjab: "Amritsar, Jalandhar, Ludhiana, Patiala",
  Rajasthan: "Ajmer, Bikaner, Jaipur, Jodhpur, Kota, Udaipur",
  Sikkim: "Gangtok",
  "Tamil Nadu": "Chennai, Coimbatore, Madurai, Salem, Tiruchirappalli, Tirunelveli",
  Telangana: "Hyderabad, Warangal",
  Tripura: "Agartala",
  "Uttar Pradesh": "Agra, Aligarh, Ayodhya, Bareilly, Etawah, Firozabad, Ghaziabad, Gorakhpur, Jhansi, Kanpur, Lucknow, Mathura, Meerut, Moradabad, Muzaffarnagar, Noida, Prayagraj, Saharanpur, Varanasi",
  Uttarakhand: "Dehradun, Haldwani, Haridwar, Rishikesh",
  "West Bengal": "Darjeeling, Durgapur, Kolkata, Siliguri",
};

/** { "meerut": "Uttar Pradesh", … }: small enough to send to the form. */
export const STATE_OF: Record<string, State> = Object.fromEntries(
  Object.entries(BY_STATE).flatMap(([state, towns]) => towns.split(", ").map((c) => [c.toLowerCase(), state as State])));
