import { useState } from "react";
import { submitReport, uploadImage, resolveImageUrl } from "../api";

const initialForm = {
  raw_report: "",
  image_description: "",
  transcribed_audio: "",
  duplicate_count: 0,
  affected_population: "",
  reporter_location: "",
  available_resources: "",
  reporter_info: "",
};

export default function ReportForm({ onSubmitted }) {
  const [form, setForm] = useState(initialForm);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function handleImageChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  function clearImage() {
    setImageFile(null);
    setImagePreview(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.raw_report.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      let image_url = "";
      if (imageFile) {
        const uploaded = await uploadImage(imageFile);
        image_url = uploaded.image_url;
      }

      const report = await submitReport({
        ...form,
        image_url,
        duplicate_count: Number(form.duplicate_count) || 0,
      });
      onSubmitted?.(report);
      setForm(initialForm);
      clearImage();
    } catch (err) {
      setError(err.message || "Failed to submit report.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="section-label">Submit Incident Report</div>

      {error && <div className="form-error">{error}</div>}

      <div className="field">
        <label>What's happening? *</label>
        <textarea
          rows={4}
          placeholder="Describe the emergency: location, people affected, immediate dangers..."
          value={form.raw_report}
          onChange={(e) => update("raw_report", e.target.value)}
          required
        />
      </div>

      <div className="field">
        <label>Upload a photo (optional)</label>
        {imagePreview ? (
          <div className="image-preview">
            <img src={imagePreview} alt="Preview" />
            <button type="button" className="link-btn" onClick={clearImage}>
              Remove photo
            </button>
          </div>
        ) : (
          <input type="file" accept="image/*" onChange={handleImageChange} />
        )}
      </div>

      <div className="field">
        <label>Image description (optional)</label>
        <textarea
          rows={2}
          placeholder="What does the photo show?"
          value={form.image_description}
          onChange={(e) => update("image_description", e.target.value)}
        />
      </div>

      <div className="field">
        <label>Voice transcript (optional)</label>
        <textarea
          rows={2}
          placeholder="Transcribed audio message, if submitted by voice"
          value={form.transcribed_audio}
          onChange={(e) => update("transcribed_audio", e.target.value)}
        />
      </div>

      <div className="field-row">
        <div className="field">
          <label>Duplicate reports nearby</label>
          <input
            type="number"
            min="0"
            value={form.duplicate_count}
            onChange={(e) => update("duplicate_count", e.target.value)}
          />
        </div>
        <div className="field">
          <label>Affected population</label>
          <input
            type="text"
            placeholder="e.g. ~120 residents"
            value={form.affected_population}
            onChange={(e) => update("affected_population", e.target.value)}
          />
        </div>
      </div>

      <div className="field">
        <label>Location</label>
        <input
          type="text"
          placeholder="Street, landmark, or coordinates"
          value={form.reporter_location}
          onChange={(e) => update("reporter_location", e.target.value)}
        />
      </div>

      <div className="field">
        <label>Available resources nearby (optional)</label>
        <textarea
          rows={2}
          placeholder="e.g. 2 rescue boats 3km away, hospital 5km away"
          value={form.available_resources}
          onChange={(e) => update("available_resources", e.target.value)}
        />
      </div>

      <div className="field">
        <label>Your name / contact</label>
        <input
          type="text"
          placeholder="Reporter info"
          value={form.reporter_info}
          onChange={(e) => update("reporter_info", e.target.value)}
        />
      </div>

      <button className="submit-btn" type="submit" disabled={submitting}>
        {submitting ? "Dispatching to CrisisIQ…" : "Submit Report"}
      </button>

      <p className="form-note">
        Submitting kicks off the CrisisIQ crew (classification, severity, location,
        resources, protocol, and coordination agents) and streams live status to
        your report list below.
      </p>
    </form>
  );
}
