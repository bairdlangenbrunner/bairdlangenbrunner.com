import React from "react";

// Set this to your public contact address to show the email link. Left blank so no address is published by accident.
const EMAIL = "";

const links = [
  { label: "github", href: "https://github.com/bairdlangenbrunner" },
  { label: "google scholar", href: "https://scholar.google.com/citations?user=QWDQ5fIAAAAJ" },
  ...(EMAIL ? [{ label: "email", href: `mailto:${EMAIL}` }] : []),
  { label: "site source", href: "https://github.com/bairdlangenbrunner/bairdlangenbrunner" },
];

const Footer = (props: React.HTMLAttributes<HTMLElement>) => {
  return (
    <footer {...props}>
      <div className="footer-content">
        <ul className="footer-links">
          {links.map(({ label, href }) => (
            <li key={label}>
              <a
                href={href}
                {...(href.startsWith("http")
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
              >
                {label}
                {href.startsWith("http") && (
                  <span className="sr-only"> (opens in new tab)</span>
                )}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
};

export default Footer;
