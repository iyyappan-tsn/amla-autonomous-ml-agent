import Link from "next/link";
import { Brand } from "./brand";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="container-wide py-12">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-xs">
            <Brand />
            <p className="mt-4 text-sm leading-6 text-muted">
              Transparent machine learning, from raw dataset to validated model.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            <div>
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-ink">Platform</p>
              <div className="flex flex-col gap-2 text-sm text-muted">
                <Link href="/dashboard" className="hover:text-brand">Workspace</Link>
                <Link href="/agent-activity" className="hover:text-brand">Agent Activity</Link>
                <Link href="/generated-model" className="hover:text-brand">Models</Link>
              </div>
            </div>
            <div>
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-ink">Company</p>
              <div className="flex flex-col gap-2 text-sm text-muted">
                <Link href="/#about" className="hover:text-brand">About</Link>
                <Link href="/#features" className="hover:text-brand">Features</Link>
                <Link href="mailto:hello@amla.ai" className="hover:text-brand">Contact</Link>
              </div>
            </div>
            <div>
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-ink">Legal</p>
              <div className="flex flex-col gap-2 text-sm text-muted">
                <span>Privacy Policy</span>
                <span>Terms</span>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-line pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 AMLA. All rights reserved.</span>
          <span>
            Final year project of{" "}
            <a href="https://github.com/iyyappan-tsn" target="_blank" rel="noreferrer" className="font-semibold text-brand hover:underline">
              Iyyappan S
            </a>
            .
          </span>
        </div>
      </div>
    </footer>
  );
}
