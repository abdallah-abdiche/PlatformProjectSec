import "../css/About.css";

function About() {
  return (  
    <section id="about" className="about-section animate-slide-up">
      <div className="about-container">
        <div className="about-brand-story">
          <span className="about-tag">OUR VALUES</span>
          <h2 className="about-title">Designed with Intention, Crafted to Last</h2>
          <p className="about-text">
            At Atelier, we believe that the objects we surround ourselves with should be chosen with care. We design essential everyday pieces that reject transient trends, opting instead for timeless form, superb durability, and honest craftsmanship.
          </p>
          <p className="about-text">
            Every material is sourced responsibly, and every piece is built to serve you reliably for a lifetime. We are committed to minimalism not just as an aesthetic, but as a path to a more deliberate and conscious way of living.
          </p>
        </div>
        
        <div className="about-values-grid">
          <div className="value-card">
            <div className="value-icon">
              <i className="fa-solid fa-leaf"></i>
            </div>
            <div className="value-details">
              <h3 className="value-title">Sustainably Sourced</h3>
              <p className="value-desc">We prioritize organic, renewable, and carbon-neutral materials that honor and protect the planet.</p>
            </div>
          </div>

          <div className="value-card">
            <div className="value-icon">
              <i className="fa-solid fa-hands-holding"></i>
            </div>
            <div className="value-details">
              <h3 className="value-title">Artisan Craft</h3>
              <p className="value-desc">Partnering with family-owned workshops to preserve traditional techniques and ensure fair labor.</p>
            </div>
          </div>

          <div className="value-card">
            <div className="value-icon">
              <i className="fa-solid fa-infinity"></i>
            </div>
            <div className="value-details">
              <h3 className="value-title">Lifetime Promise</h3>
              <p className="value-desc">Thoughtfully constructed details and durable materials ensure your pieces stand the test of time.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default About;
