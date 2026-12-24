// All business content lives here so copy and prices only need to change in one place.

export const site = {
  url: "https://djsdetails.com",
  name: "DJ's Details",
  owner: "Dillan Akinc",
  phone: "+17816902612",
  displayPhone: "(781) 690-2612",
  email: "djsdetailsbusiness@gmail.com",
  instagram: { handle: "@detailed_by_dj", url: "https://www.instagram.com/detailed_by_dj" },
  serviceArea: ["Needham", "Newton", "Wellesley", "Dedham", "Westwood", "Brookline", "Greater Boston"],
};

export type ServiceId = "full" | "interior" | "exterior";

export interface Service {
  id: ServiceId;
  name: string;
  price: number;
  /** Appointment length used to build bookable time slots. */
  minutes: number;
  desc: string;
  includes: string[];
  image: string;
}

export const services: Service[] = [
  {
    id: "full",
    name: "Full Detail",
    price: 150,
    minutes: 240,
    desc: "Inside and out. The complete refresh that makes your car feel brand new.",
    includes: ["Full interior deep clean", "Full exterior hand wash", "Paint protection"],
    image: "/images/before-after/exterior-after.jpg",
  },
  {
    id: "interior",
    name: "Interior Detail",
    price: 100,
    minutes: 180,
    desc: "A careful, non-toxic deep clean of every surface inside.",
    includes: ["Stain removal", "Wet & dry vacuum", "Leather conditioning", "Interior glass"],
    image: "/images/before-after/pet-hair-interior-after.jpg",
  },
  {
    id: "exterior",
    name: "Exterior Detail",
    price: 60,
    minutes: 120,
    desc: "A paint-safe hand wash for a clean, glossy finish.",
    includes: ["Snow foam pre-wash", "Hand wash & dry", "Tire & rim shine", "Paint protection"],
    image: "/images/foam-wash.jpeg",
  },
];

export const addOns = [
  { id: "pet-hair", name: "Pet hair removal", short: "Pet hair", price: 30 },
  { id: "large-vehicle", name: "Large vehicle (3-row SUV, van, truck)", short: "Large vehicle", price: 30 },
] as const;

// Photo pairs are pre-aligned so the slider transition lines up; keep each pair the same size.
export const beforeAfter = [
  {
    label: "Exterior detail",
    before: "/images/before-after/exterior-before.jpg",
    after: "/images/before-after/exterior-after.jpg",
    width: 1093,
    height: 820,
  },
  {
    label: "Interior + pet hair removal",
    before: "/images/before-after/pet-hair-interior-before.jpg",
    after: "/images/before-after/pet-hair-interior-after.jpg",
    width: 548,
    height: 686,
  },
  {
    label: "Large vehicle interior",
    before: "/images/before-after/suv-interior-before.jpg",
    after: "/images/before-after/suv-interior-after.jpg",
    width: 396,
    height: 496,
  },
];

const priceOf = (id: ServiceId) => `$${services.find((s) => s.id === id)!.price}`;

export const faqs = [
  {
    question: "Does DJ's Details come to my home or office?",
    answer:
      "Yes. DJ's Details is a mobile auto detailing service for Needham and the Greater Boston area. DJ comes to your home, driveway, or another location when conditions allow.",
  },
  {
    question: "What do I need to have ready?",
    answer:
      "An accessible electrical outlet and a water spigot with a hose connection within reach of where your car is parked. DJ brings everything else: products, tools, and equipment.",
  },
  {
    question: "What areas does DJ's Details serve?",
    answer:
      "DJ's Details is based in Needham, Massachusetts and serves nearby communities including Newton, Wellesley, Dedham, Westwood, Brookline, and surrounding towns by appointment.",
  },
  {
    question: "How much does mobile car detailing cost?",
    answer: `Full details are ${priceOf("full")}, interior details are ${priceOf("interior")}, and exterior details are ${priceOf("exterior")}. Pet hair removal and large vehicles (3-row SUVs, vans, trucks) are $${addOns[0].price} each.`,
  },
  {
    question: "How does booking work?",
    answer:
      "Pick a service and an open time in the booking form. DJ will confirm your appointment personally, usually within 24 hours.",
  },
  {
    question: "Who performs the detail?",
    answer:
      "DJ does every detail himself, so you always know who's working on your car.",
  },
];
