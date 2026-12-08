import { useEffect, useRef, useState } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { FileText, Plus, Trash2, Upload, X } from "lucide-react";
import { useTranslation, translate } from "../../../locale/i18n";
import { sportService } from "../../../service/sportService";
import { coachApplicationService } from "../../../service/coachApplicationService";
import { describeRequestError } from "../../../utils/requestError";
import { successPopup } from "../../../components/pop-up";

const inputClass = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const rowClass = "grid gap-2 border-b border-slate-100 py-4 last:border-b-0 sm:grid-cols-[minmax(10rem,12rem)_minmax(0,1fr)] sm:gap-5";
const isImage = (file) => file?.type.startsWith("image/");
const isCertificateFile = (file) => isImage(file) || file?.type === "application/pdf";

function FilePicker({ id, file, accept, chooseLabel, formatHint, onChange, onRemove }) {
  const t = useTranslation();
  return <div className="min-w-0">
    <label htmlFor={id} className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/50 px-4 py-4 text-center transition hover:border-blue-400 hover:bg-blue-50 focus-within:ring-2 focus-within:ring-blue-400">
      <Upload size={23} className="text-blue-600" aria-hidden="true" />
      <span className="text-sm font-semibold text-blue-700">{chooseLabel}</span>
      <span className="text-xs text-slate-500">{formatHint}</span>
      <input id={id} type="file" accept={accept} className="sr-only" onChange={(event) => {
        onChange(event.target.files?.[0] || null);
        event.target.value = "";
      }} />
    </label>
    {file && <div className="mt-2 flex min-w-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
      <FileText size={18} className="shrink-0 text-blue-600" aria-hidden="true" />
      <span className="min-w-0 flex-1 truncate">{t("coachGroupPage.application.messages.selectedFile", { name: file.name })}</span>
      <button type="button" onClick={onRemove} aria-label={t("coachGroupPage.application.actions.removeFile", { name: file.name })} className="rounded-md p-1 text-slate-500 hover:bg-red-50 hover:text-red-600"><X size={17} /></button>
    </div>}
  </div>;
}

export function buildCoachApplicationPayload(form) {
  const required = ["bio", "teaching_content", "target_audience", "fee_info"];
  if (required.some((field) => !form[field]?.trim())) {
    throw new Error(translate("coachGroupPage.application.errors.requiredFields"));
  }

  const sportIds = [...new Set(form.sport_ids.filter(Boolean))];
  if (!sportIds.length) throw new Error(translate("coachGroupPage.application.errors.selectSport"));

  if (form.certificates.some(({ file, title }) => !file || !title.trim())) {
    throw new Error(translate("coachGroupPage.application.errors.incompleteCertificate"));
  }

  // Selected files remain in the form until an upload API can return owned file IDs.
  return {
    bio: form.bio.trim(),
    teaching_content: form.teaching_content.trim(),
    target_audience: form.target_audience.trim(),
    ...(form.experience.trim() ? { experience: form.experience.trim() } : {}),
    fee_info: form.fee_info.trim(),
    sport_ids: sportIds,
  };
}

export default function CoachApplicationDialog({ initialSportId, onClose }) {
  const t = useTranslation();
  const [form, setForm] = useState({
    bio: "", teaching_content: "", target_audience: "", experience: "", fee_info: "",
    photo_file: null, sport_ids: [], certificates: [],
  });
  const [sports, setSports] = useState([]);
  const [loadingSports, setLoadingSports] = useState(true);
  const [sportsError, setSportsError] = useState("");
  const [retrySports, setRetrySports] = useState(0);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    let active = true;
    setLoadingSports(true);
    setSportsError("");
    sportService.getSportList()
      .then((response) => {
        if (!active) return;
        const items = Array.isArray(response?.items) ? response.items : [];
        setSports(items);
        if (initialSportId && items.some((sport) => String(sport.id) === String(initialSportId))) {
          setForm((current) => current.sport_ids.length ? current : { ...current, sport_ids: [String(initialSportId)] });
        }
      })
      .catch((failure) => { if (active) setSportsError(describeRequestError(failure).message); })
      .finally(() => { if (active) setLoadingSports(false); });
    return () => { active = false; };
  }, [initialSportId, retrySports]);

  const setField = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setError("");
  };
  const toggleSport = (sportId) => {
    const id = String(sportId);
    setForm((current) => ({ ...current, sport_ids: current.sport_ids.includes(id)
      ? current.sport_ids.filter((selected) => selected !== id)
      : [...current.sport_ids, id] }));
    setError("");
  };
  const updateCertificate = (index, name, value) => {
    setForm((current) => ({ ...current, certificates: current.certificates.map((certificate, i) =>
      i === index ? { ...certificate, [name]: value } : certificate) }));
    setError("");
  };
  const selectPhoto = (file) => {
    if (file && !isImage(file)) {
      setError(t("coachGroupPage.application.errors.invalidPhotoType"));
      return;
    }
    setField("photo_file", file);
  };
  const selectCertificateFile = (index, file) => {
    if (file && !isCertificateFile(file)) {
      setError(t("coachGroupPage.application.errors.invalidCertificateType"));
      return;
    }
    updateCertificate(index, "file", file);
  };
  const submit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;
    let payload;
    try {
      payload = buildCoachApplicationPayload(form);
    } catch (failure) {
      setError(failure.message);
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setError("");
    try {
      await coachApplicationService.submit(payload);
      onClose();
      successPopup(t("coachGroupPage.application.feedback.title"), t("coachGroupPage.application.feedback.submitted"));
    } catch (failure) {
      const feedback = describeRequestError(failure, {
        409: {
          title: t("coachGroupPage.application.errors.alreadyAppliedTitle"),
          message: t("coachGroupPage.application.errors.alreadyApplied"),
        },
      });
      setError(feedback.message);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return <Dialog open onClose={() => { if (!submitting) onClose(); }} className="relative z-[80]">
    <div className="fixed inset-0 bg-slate-950/60" aria-hidden="true" />
    <div className="fixed inset-0 flex items-end justify-center sm:items-center sm:p-5">
      <DialogPanel className="flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-7">
          <div>
            <DialogTitle className="text-xl font-bold text-slate-900">{t("coachGroupPage.application.title")}</DialogTitle>
            <p className="mt-1 text-sm text-slate-600">{t("coachGroupPage.application.description")}</p>
          </div>
          <button type="button" disabled={submitting} onClick={onClose} aria-label={t("coachGroupPage.application.actions.close")} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-100 disabled:opacity-50"><X size={20} /></button>
        </div>
        <form onSubmit={submit} className="min-h-0 overflow-y-auto px-5 pb-6 sm:px-7" noValidate>
          {[
            ["bio", "bio", 4],
            ["teaching_content", "teachingContent", 4],
            ["target_audience", "targetAudience", 3],
            ["experience", "experience", 3],
            ["fee_info", "feeInfo", 3],
          ].map(([name, label, rows]) => <div className={rowClass} key={name}>
            <label htmlFor={`coach-${name}`} className="pt-1 text-sm font-semibold text-slate-700">{t(`coachGroupPage.application.fields.${label}`)}{name !== "experience" && <span className="ml-1 text-red-600" aria-hidden="true">*</span>}</label>
            <textarea id={`coach-${name}`} value={form[name]} onChange={(event) => setField(name, event.target.value)} required={name !== "experience"} rows={rows} className={inputClass} />
          </div>)}

          <div className={rowClass} role="group" aria-labelledby="coach-sports-label">
            <p id="coach-sports-label" className="pt-1 text-sm font-semibold text-slate-700">{t("coachGroupPage.application.fields.sports")}<span className="ml-1 text-red-600" aria-hidden="true">*</span></p>
            <div className="min-w-0">
              {loadingSports && <p role="status" className="text-sm text-slate-500">{t("coachGroupPage.application.messages.loadingSports")}</p>}
              {sportsError && <p role="alert" className="text-sm text-red-700">{sportsError} <button type="button" onClick={() => setRetrySports((value) => value + 1)} className="font-semibold underline">{t("coachGroupPage.application.actions.retry")}</button></p>}
              {!loadingSports && !sportsError && sports.length === 0 && <p className="text-sm text-slate-500">{t("coachGroupPage.application.messages.noSports")}</p>}
              <div className="grid gap-2 sm:grid-cols-2">{sports.map((sport) => <label key={sport.id} className="flex min-h-11 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800">
                <input type="checkbox" checked={form.sport_ids.includes(String(sport.id))} onChange={() => toggleSport(sport.id)} className="h-4 w-4 accent-blue-600" />{sport.name}
              </label>)}</div>
            </div>
          </div>

          <div className={rowClass}>
            <div className="pt-1 text-sm font-semibold text-slate-700">{t("coachGroupPage.application.fields.photo")}</div>
            <FilePicker id="coach-photo" file={form.photo_file} accept="image/*" chooseLabel={t("coachGroupPage.application.actions.choosePhoto")} formatHint={t("coachGroupPage.application.messages.photoFormat")} onChange={selectPhoto} onRemove={() => setField("photo_file", null)} />
          </div>

          <div className={rowClass}>
            <div className="pt-1 text-sm font-semibold text-slate-700">{t("coachGroupPage.application.fields.certificates")}</div>
            <div className="min-w-0 space-y-3">
              {form.certificates.map((certificate, index) => <div key={index} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between"><p className="text-sm font-semibold text-slate-700">{t("coachGroupPage.application.messages.certificateNumber", { number: index + 1 })}</p><button type="button" onClick={() => setForm((current) => ({ ...current, certificates: current.certificates.filter((_, i) => i !== index) }))} aria-label={t("coachGroupPage.application.actions.removeCertificate", { number: index + 1 })} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 size={17} /></button></div>
                <label className="mt-2 block text-xs font-medium text-slate-600">{t("coachGroupPage.application.fields.certificateTitle")}<input value={certificate.title} onChange={(event) => updateCertificate(index, "title", event.target.value)} className={inputClass} /></label>
                <div className="mt-3"><FilePicker id={`coach-certificate-${index}`} file={certificate.file} accept="image/*,application/pdf" chooseLabel={t("coachGroupPage.application.actions.chooseCertificate")} formatHint={t("coachGroupPage.application.messages.certificateFormat")} onChange={(file) => selectCertificateFile(index, file)} onRemove={() => updateCertificate(index, "file", null)} /></div>
              </div>)}
              <button type="button" onClick={() => setForm((current) => ({ ...current, certificates: [...current.certificates, { title: "", file: null }] }))} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-blue-200 px-3 text-sm font-semibold text-blue-700 hover:bg-blue-50"><Plus size={16} />{t("coachGroupPage.application.actions.addCertificate")}</button>
              <p className="text-xs text-slate-500">{t("coachGroupPage.application.messages.certificateHint")}</p>
            </div>
          </div>

          {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <div className="sticky bottom-0 mt-5 flex justify-end gap-3 border-t border-slate-200 bg-white py-4">
            <button type="button" disabled={submitting} onClick={onClose} className="min-h-11 rounded-xl border border-slate-300 px-5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{t("coachGroupPage.application.actions.cancel")}</button>
            <button type="submit" disabled={submitting || loadingSports || Boolean(sportsError) || !sports.length} className="min-h-11 rounded-xl bg-blue-600 px-5 font-bold text-white hover:bg-blue-700 disabled:opacity-50">{submitting ? t("coachGroupPage.application.actions.submitting") : t("coachGroupPage.application.actions.submit")}</button>
          </div>
        </form>
      </DialogPanel>
    </div>
  </Dialog>;
}
