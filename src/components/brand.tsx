import Link from "next/link";

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link className={`brand${light ? " brand-light" : ""}`} href="/" aria-label="SkillFolio home">
      <span className="brand-mark" aria-hidden="true"><span /><span /><span /></span>
      <span>skillfolio<span className="brand-dot">.</span></span>
    </Link>
  );
}
