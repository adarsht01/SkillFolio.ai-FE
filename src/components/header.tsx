import Link from "next/link";
import { Brand } from "@/components/brand";

export function Header() {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <Brand />
        <nav className="header-nav" aria-label="Main navigation">
          <a href="/#how-it-works">How it works</a>
          <a href="/#for-talent">For talent</a>
        </nav>
        <div className="header-actions">
          <Link className="nav-login" href="/login">Log in</Link>
          <Link className="button button-dark button-small" href="/register">Get started <span aria-hidden="true">↗</span></Link>
        </div>
      </div>
    </header>
  );
}
