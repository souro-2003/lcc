"use client";

import Link from "next/link";
import { useState } from "react";

type FinderCard = { slug: string; title: string; validity: string; colour: string };

// Plain answers mapped to the card most people in that situation need.
const OPTIONS: [string, string][] = [
  ["I am new and will work as a labourer", "cscs-green-labourer-card"],
  ["I am on an apprenticeship", "cscs-apprentice-card"],
  ["I am registered for an NVQ or SVQ but have not finished it", "cscs-trainee-card"],
  ["I have site experience but no qualification yet", "cscs-experienced-worker-card"],
  ["I have an NVQ or SVQ level 2 in my trade", "cscs-blue-skilled-worker-card"],
  ["I have an NVQ or SVQ level 3 in my trade", "cscs-gold-skilled-worker-card"],
  ["I am a site supervisor with a supervisory NVQ", "cscs-gold-supervisor-card"],
  ["I am a site manager with a management NVQ", "cscs-black-manager-card"],
  ["I have a construction degree, HND or HNC", "cscs-white-academically-qualified-person-card"],
  ["I am a member of a construction professional body", "cscs-white-professionally-qualified-person-card"],
];

export default function CardFinder({ cards }: { cards: FinderCard[] }) {
  const options = OPTIONS.filter(([, slug]) => cards.some((c) => c.slug === slug));
  const [choice, setChoice] = useState("");
  const card = cards.find((c) => c.slug === choice);
  if (!options.length) return null;

  return (
    <div className="border border-line bg-white p-6 sm:p-8">
      <p className="text-sm font-semibold text-brand">Card finder</p>
      <h2 className="mt-1 text-2xl font-semibold text-navy">Not sure which card you need?</h2>
      <label htmlFor="finder" className="label mt-5">Which best describes you?</label>
      <select id="finder" className="input" value={choice} onChange={(e) => setChoice(e.target.value)}>
        <option value="">Choose one</option>
        {options.map(([label, slug]) => <option key={slug} value={slug}>{label}</option>)}
      </select>
      {card ? (
        <div className="mt-5 flex flex-wrap items-center gap-4 border-l-4 bg-neutral/30 p-4" style={{ borderLeftColor: card.colour }}>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-ink/60">You most likely need</p>
            <p className="text-lg font-semibold text-navy">{card.title}</p>
            {card.validity ? <p className="text-sm font-semibold text-error">Validity: {card.validity}</p> : null}
          </div>
          <div className="flex gap-2">
            <Link href={`/cscs-cards/${card.slug}`} className="btn-outline btn-sm">Know more</Link>
            <Link href={`/cscs-cards/${card.slug}#apply`} className="btn btn-sm">Apply now</Link>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-sm text-ink/60">Pick the line that fits you best. You can always call us to check before you apply.</p>
      )}
    </div>
  );
}
