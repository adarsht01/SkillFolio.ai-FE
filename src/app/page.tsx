import Link from "next/link";
import { Header } from "@/components/header";
import { DeveloperContact } from "@/components/developer-contact";

export default function HomePage() {
  return (
    <main>
      <Header />
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> YOUR WORK, IN CONTEXT</div>
            <h1>Your next opportunity<br />starts with <em>your story.</em></h1>
            <p className="hero-lede">A living portfolio that helps people understand what you do best. Share your work once. Let your experience speak for itself.</p>
            <div className="hero-cta">
              <Link className="button button-dark" href="/register">Build your SkillFolio <span aria-hidden="true">↗</span></Link>
              <Link className="button button-plain" href="/login">I already have an account <span aria-hidden="true">→</span></Link>
            </div>
            <div className="trust-line"><div className="avatar-stack"><span>AM</span><span>JK</span><span>SP</span></div><span>Made for the work behind your résumé.</span></div>
          </div>
          <div className="hero-art" aria-label="Preview of a candidate profile and conversation">
            <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
            <div className="profile-card">
              <div className="profile-top"><span className="profile-kicker">SKILLFOLIO / PROFILE</span><span className="online-dot" /></div>
              <div className="profile-avatar">A<span>✳</span></div>
              <h2>Alex Morgan</h2>
              <p className="profile-role">Product designer &amp; systems thinker</p>
              <div className="profile-tags"><span>Product design</span><span>Research</span><span>Systems</span></div>
              <div className="profile-rule" />
              <div className="profile-stat-row"><div><b>8 yrs</b><small>making things</small></div><div><b>12</b><small>projects shipped</small></div><div><b>04</b><small>teams built</small></div></div>
            </div>
            <div className="chat-card">
              <div className="chat-head"><span className="chat-spark">✳</span><div><b>Alex’s profile assistant</b><small>Knows the work, not just the title</small></div><span className="chat-menu">•••</span></div>
              <div className="chat-message visitor-message">What was Alex’s role in the Northstar redesign?</div>
              <div className="chat-message assistant-message"><span className="mini-spark">✳</span><p>Alex led the end-to-end redesign of Northstar’s onboarding, partnering with research and engineering to improve activation by <b>28%</b>.</p></div>
              <div className="chat-input-preview">Ask about Alex’s work… <span>↑</span></div>
            </div>
            <span className="art-note note-one">A profile with depth <i>↙</i></span>
            <span className="art-note note-two"><i>↗</i> Answers grounded in your work</span>
          </div>
        </div>
        <div className="hero-bottom container"><span>BUILT FOR PEOPLE WHO MAKE THINGS</span><div className="ticker"><span>DESIGN</span><b>✳</b><span>ENGINEERING</span><b>✳</b><span>PRODUCT</span><b>✳</b><span>RESEARCH</span><b>✳</b><span>CREATIVE</span></div><span>AND THE WORK THAT CONNECTS THEM</span></div>
      </section>
      <section className="how-section" id="how-it-works">
        <div className="container">
          <div className="section-heading"><div className="eyebrow"><span className="eyebrow-dot" /> A BETTER WAY TO BE KNOWN</div><h2>More than a profile.<br /><em>A point of view.</em></h2><p>Your best work deserves more than a bullet point. SkillFolio gives it a place to live, and a way for others to explore it.</p></div>
          <div className="steps-grid"><article className="step-card"><span className="step-number">01 / ADD YOUR WORK</span><div className="step-icon icon-doc">↗</div><h3>Bring your work together</h3><p>Upload your résumé, case studies, and the details that make your experience yours.</p><div className="paper-stack"><span>resume.pdf <b>✓</b></span><span>case-study.docx <b>✓</b></span></div></article><article className="step-card step-card-dark"><span className="step-number">02 / MAKE IT YOURS</span><div className="step-icon icon-spark">✳</div><h3>Give your experience a voice</h3><p>Your work becomes a thoughtful, searchable profile, ready to answer the questions a résumé can’t.</p><div className="voice-lines"><span /><span /><span /></div></article><article className="step-card"><span className="step-number">03 / SHARE A LINK</span><div className="step-icon icon-link">↗</div><h3>Let the right people in</h3><p>Share one simple link. Hiring teams can explore your background at their own pace.</p><div className="mini-link">skillfolio.ai/hireme/you <b>↗</b></div></article></div>
        </div>
      </section>
      <section className="closing-section" id="for-talent"><div className="container closing-inner"><div><div className="eyebrow"><span className="eyebrow-dot" /> START WITH WHAT YOU’VE DONE</div><h2>The work is yours.<br /><em>Make it easy to see.</em></h2></div><Link className="button button-light" href="/register">Create your SkillFolio <span aria-hidden="true">↗</span></Link></div></section>
      <footer className="site-footer"><div className="container footer-inner"><span>© 2026 SkillFolio</span><span>YOUR WORK, WITH ROOM TO BREATHE.</span><DeveloperContact /><Link href="/login">Log in ↗</Link></div></footer>
    </main>
  );
}
