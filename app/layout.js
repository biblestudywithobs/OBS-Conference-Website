import "./globals.css";

const DESCRIPTION = "Enter the Word. Find your place. OBS Conference ’27 — January 9, 2027, Scripture Union House, Samonda, Ibadan, Oyo State, Nigeria. Registration is free.";
const OG_IMAGE = { url: "/og-image.jpg", width: 1200, height: 630, alt: "I have registered for the OBS Conference 2027 — register free" };

export const metadata = {
  metadataBase: new URL("https://conference.biblestudywithobs.com"),
  title: "OBS Conference ’27",
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    url: "/",
    siteName: "OBS Conference ’27",
    title: "OBS Conference ’27 — Register free",
    description: DESCRIPTION,
    images: [OG_IMAGE],
  },
  twitter: { card: "summary_large_image", title: "OBS Conference ’27 — Register free", description: DESCRIPTION, images: [OG_IMAGE.url] },
};

export const viewport = { themeColor: "#071B12" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Montserrat:ital,wght@0,400;0,500;0,600;0,700;1,500&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
