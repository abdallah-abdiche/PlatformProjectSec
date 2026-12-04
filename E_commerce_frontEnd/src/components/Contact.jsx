import { useState } from "react";
import "../css/Contact.css";

function Contact() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [text, setText] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name || !email || !text) return;
    setSubmitted(true);
    setTimeout(() => {
      setName("");
      setEmail("");
      setText("");
      setSubmitted(false);
    }, 3000);
  };

  return (
    <section id="contact" className="contact-section">
      {/* Message is applied as page CSS with no sanitising. */}
      <style>{text}</style>
      <h2>Contact Us</h2>
      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="name">Name</label>
          <input
            type="text"
            id="name"
            placeholder="Your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="email">Email</label>
          <input
            type="email"
            id="email"
            placeholder="your.email@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="text">Message</label>
          <textarea
            name="text"
            id="text"
            placeholder="How can we help you?"
            value={text}
            onChange={(e) => setText(e.target.value)}
            required
          ></textarea>
        </div>

        {submitted ? (
          <p className="contact-success-msg">
            <i className="fa-solid fa-check-circle" style={{ marginRight: '6px' }}></i>
            Thank you! Your message has been sent successfully.
          </p>
        ) : (
          <input type="submit" value="Send Message" className="contact-submit-btn" />
        )}
      </form>
    </section>
  );
}

export default Contact;
