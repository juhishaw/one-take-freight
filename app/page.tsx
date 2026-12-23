import { Experience } from "@/components/Experience";
import { QuoteForm } from "@/components/QuoteForm";
import { site } from "@/site.config";

export default function Page() {
  const ld = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: site.brand.name,
    description: site.brand.description,
    serviceType: "Freight and logistics",
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <Experience>
        <QuoteForm />
        <footer className="relative flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 border-t border-white/25 bg-ink px-5 py-7 md:px-10">
          <p className="font-bold">{site.brand.name}</p>
          <a className="inline-flex min-h-6 items-center underline underline-offset-4 hover:text-accent" href={`mailto:${site.quote.email}`}>{site.quote.email}</a>
        </footer>
      </Experience>
    </>
  );
}
