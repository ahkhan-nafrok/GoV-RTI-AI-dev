/**
 * Demo personas — 2-3 fixed identities used by both login doors
 * (Demo Account and the mocked DigiLocker "linked accounts" screen).
 * Same list, different presentation — see lib/auth/digilocker-mock.ts.
 *
 * Minimal placeholder data. Swap in whatever names/addresses you want
 * for the actual demo scenarios — nothing else in the app cares what
 * these values are, only that personaId stays stable.
 */

export type Persona = {
  id: string;
  name: string;
  address: string;
};

export const personas: Persona[] = [
  {
    id: "persona-anika",
    name: "Anika Sharma",
    address: "14 MG Road, Indiranagar, Bengaluru, Karnataka 560038",
  },
  {
    id: "persona-ravi",
    name: "Ravi Kumar",
    address: "27 Lodhi Colony, New Delhi, Delhi 110003",
  },
  {
    id: "persona-fatima",
    name: "Fatima Khan",
    address: "9 Park Street, Kolkata, West Bengal 700016",
  },
];

export function getPersonaById(id: string): Persona | undefined {
  return personas.find((p) => p.id === id);
}