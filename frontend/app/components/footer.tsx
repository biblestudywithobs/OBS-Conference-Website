import { FaInstagram, FaLinkedin, FaTiktok } from "react-icons/fa";

const socials = [
  {
    label: "Instagram",
    href: "https://www.instagram.com/openbibleschool",
    icon: <FaInstagram />,
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/company/bible-study-with-obs/",
    icon: <FaLinkedin />,
  },
  {
    label: "TikTok",
    href: "https://www.tiktok.com/@openbibleschool",
    icon: <FaTiktok />,
  },
];

export default function Footer() {
  return (
    <footer className="bg-forest px-6 pt-14 text-cream">
      <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-3">
        <div>
          <img src="/images/obs-logo-footer.png" alt="OBS — Open Bible School" className="h-12 w-auto" />
          <p className="mt-2 text-sm">A gathering by Open Bible School.</p>
          <p className="mt-2 max-w-xs text-xs text-cream/70">
            Opening the Scriptures. Growing in understanding. Making room for one another.
          </p>
        </div>

        <div>
          <h4 className="text-[11px] font-semibold uppercase tracking-widest text-gold">
            Make a day of it
          </h4>
          <ul className="mt-3 space-y-1 text-sm text-cream/80">
            <li>January 9, 2027</li>
            <li>9 AM–5 PM WAT</li>
            <li>Scripture Union House, Samonda,</li>
            <li>Ibadan, Oyo State, Nigeria</li>
          </ul>
        </div>

        <div>
          <h4 className="text-[11px] font-semibold uppercase tracking-widest text-gold">
            Stay in the conversation
          </h4>
          <p className="mt-3 text-sm text-cream/80">
            <a href="mailto:conference@biblestudywithobs.com" className="underline underline-offset-2 hover:text-gold">conference@biblestudywithobs.com</a>
            <br />
            Samuel · <a href="https://wa.me/2347018035589" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp 2347018035589" className="underline underline-offset-2 hover:text-gold">0701 803 5589</a>
            <br />
            Peace · <a href="https://wa.me/2348120852841" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp 2348120852841" className="underline underline-offset-2 hover:text-gold">0812 085 2841</a>
            <br />
            Ife · <a href="https://wa.me/2347040725483" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp 2347040725483" className="underline underline-offset-2 hover:text-gold">0704 072 5483</a>
            <br />
            Dara · <a href="https://wa.me/2348111564010" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp 2348111564010" className="underline underline-offset-2 hover:text-gold">0811 156 4010</a>
          </p>

          <ul className="mt-5 flex gap-6">
            {socials.map(({ label, href, icon }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open Bible School on ${label}`}
                  className="flex flex-col items-start gap-2 text-cream/80 transition-colors duration-300 hover:text-gold"
                >
                  {icon}
                  <span className="text-xs">{label}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-12 flex max-w-6xl flex-col items-start justify-between gap-3 border-t border-cream/15 py-6 text-[11px] text-cream/60 sm:flex-row sm:items-center">
        <span>© 2027 Open Bible School</span>
        <span className="uppercase tracking-widest text-gold">Enter the Word. Find your place.</span>
        <a href="#" className="hover:text-gold">Back to top ↑</a>
      </div>
    </footer>
  );
}