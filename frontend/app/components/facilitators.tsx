const facilitators = [
  { id: 1, src: "/images/facilitator-silhouette-1.jpg" },
  { id: 2, src: "/images/facilitator-silhouette-2.jpg" },
  { id: 3, src: "/images/facilitator-silhouette-3.jpg" },
];

export default function Facilitators() {
  return (
    <section id="facilitators" className="scroll-mt-20 px-6 py-20">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <h2 className="font-display text-5xl uppercase text-green md:text-6xl">In good company.</h2>
          <p className="max-w-xs text-sm text-green/80 md:text-right">
            Thoughtful guides. Shared discovery. Official facilitator lineup coming soon.
          </p>
        </div>

        <div className="mt-6 grid gap-[21px] sm:mt-10 sm:grid-cols-3 sm:gap-6">
          {facilitators.map((f) => (
            <div key={f.id}>
              <div className="aspect-[3/4] overflow-hidden bg-forest">
                <img
                  src={f.src}
                  alt="Anonymous silhouette — facilitator to be announced"
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <p className="mt-2 font-display text-2xl uppercase text-green sm:mt-4">To be announced</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}