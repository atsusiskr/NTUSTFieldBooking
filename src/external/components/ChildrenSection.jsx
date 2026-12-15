import { useEffect, useState } from "react";
import { Baby, Plus, UsersRound } from "lucide-react";
import { useTranslation } from "../../locale/i18n";
import { createMyChild, listMyChildren } from "../../service/childService";
import { isValidBirthDate } from "../../utils/validator";
import { describeRequestError } from "../../utils/requestError";

const emptyChild = { name: "", birth_date: "", gender: "" };
const maxChildren = 10;

export default function ChildrenSection() {
    const t = useTranslation();
    const [children, setChildren] = useState([]);
    const [status, setStatus] = useState("loading");
    const [retry, setRetry] = useState(0);
    const [isAdding, setIsAdding] = useState(false);
    const [isParentConfirmed, setIsParentConfirmed] = useState(false);
    const [child, setChild] = useState(emptyChild);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const today = new Date();
    const maxBirthDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    useEffect(() => {
        let active = true;
        setStatus("loading");
        listMyChildren()
            .then((items) => {
                if (!active) return;
                setChildren(items);
                setStatus("ready");
            })
            .catch((requestError) => {
                if (!active) return;
                setError(describeRequestError(requestError).message);
                setStatus("error");
            });
        return () => { active = false; };
    }, [retry]);

    const closeForm = () => {
        setIsAdding(false);
        setIsParentConfirmed(false);
        setChild(emptyChild);
        setError("");
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (isSaving || !isParentConfirmed) return;
        const name = child.name.trim();
        if (!name || !child.gender || !isValidBirthDate(child.birth_date)) {
            setError(t("userPage.children.invalidData"));
            return;
        }

        setIsSaving(true);
        setError("");
        setSuccess("");
        try {
            const created = await createMyChild({ name, birth_date: child.birth_date, gender: child.gender });
            setChildren((current) => [...current, created]);
            closeForm();
            setSuccess(t("userPage.children.created"));
        } catch (requestError) {
            setError(requestError?.response?.status === 409
                ? t("userPage.children.limitReached")
                : describeRequestError(requestError).message);
        } finally {
            setIsSaving(false);
        }
    };

    const genderLabels = {
        male: t("common.messages.male"),
        female: t("common.messages.female"),
        other: t("common.messages.other"),
    };

    return (
        <section className="mt-5 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6" aria-labelledby="my-children-title">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-blue-50 text-blue-600"><UsersRound size={20} aria-hidden="true" /></span>
                    <div>
                        <h3 id="my-children-title" className="font-bold text-slate-900">{t("userPage.children.title")}</h3>
                        <p className="text-sm text-slate-500">{t("userPage.children.description")}</p>
                    </div>
                </div>
                {status === "ready" && (
                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${children.length ? "bg-blue-50 text-blue-700" : "bg-gray-100 text-gray-600"}`}>
                        {t(children.length ? "userPage.children.parent" : "userPage.children.citizen")}
                    </span>
                )}
            </div>

            {status === "loading" && <p className="mt-5 text-sm text-slate-500" role="status">{t("userPage.children.loading")}</p>}
            {status === "error" && (
                <div className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-700" role="alert">
                    <p>{error}</p>
                    <button type="button" className="mt-2 font-semibold underline" onClick={() => { setError(""); setRetry((value) => value + 1); }}>
                        {t("common.actions.reload")}
                    </button>
                </div>
            )}

            {status === "ready" && (
                <>
                    {success && <p className="mt-5 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700" role="status">{success}</p>}
                    {children.length ? (
                        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                            {children.map((item) => (
                                <li key={item.id} className="flex items-start gap-3 rounded-lg border border-gray-100 bg-gray-50 p-4">
                                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-blue-600"><Baby size={19} aria-hidden="true" /></span>
                                    <div className="min-w-0">
                                        <p className="font-bold text-slate-900">{item.name}</p>
                                        <p className="mt-1 text-sm text-slate-600">{item.birth_date} · {genderLabels[item.gender] || item.gender}</p>
                                        {Number.isInteger(item.age) && <p className="mt-1 text-xs text-slate-500">{t("userPage.children.age", { age: item.age })}</p>}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : <p className="mt-5 rounded-lg bg-gray-50 px-4 py-5 text-sm text-slate-600">{t("userPage.children.empty")}</p>}

                    {!isAdding && children.length < maxChildren && (
                        <button type="button" className="mt-5 inline-flex items-center gap-2 rounded-lg border border-blue-200 px-4 py-2 text-sm font-bold text-blue-700 transition hover:bg-blue-50" onClick={() => { setSuccess(""); setIsAdding(true); }}>
                            <Plus size={17} aria-hidden="true" />{t("userPage.children.add")}
                        </button>
                    )}
                    {children.length >= maxChildren && <p className="mt-4 text-sm text-slate-500">{t("userPage.children.limitReached")}</p>}

                    {isAdding && (
                        <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50/40 p-4 sm:p-5">
                            <h4 className="font-bold text-slate-900">{t("userPage.children.addTitle")}</h4>
                            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-lg border border-blue-100 bg-white p-4 text-sm text-slate-700">
                                <input type="checkbox" checked={isParentConfirmed} onChange={(event) => { setIsParentConfirmed(event.target.checked); setError(""); }} className="mt-0.5 h-4 w-4 accent-blue-600" />
                                <span>{t("userPage.children.parentConfirmation")}</span>
                            </label>
                            {isParentConfirmed && (
                                <form className="mt-4 space-y-4" onSubmit={handleSubmit}>
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <label className="block text-sm font-semibold text-slate-700">
                                            {t("userPage.children.name")}
                                            <input required value={child.name} onChange={(event) => setChild((current) => ({ ...current, name: event.target.value }))} className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
                                        </label>
                                        <label className="block text-sm font-semibold text-slate-700">
                                            {t("userPage.children.birthDate")}
                                            <input required type="date" max={maxBirthDate} value={child.birth_date} onChange={(event) => setChild((current) => ({ ...current, birth_date: event.target.value }))} className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
                                        </label>
                                        <label className="block text-sm font-semibold text-slate-700">
                                            {t("userPage.children.gender")}
                                            <select required value={child.gender} onChange={(event) => setChild((current) => ({ ...current, gender: event.target.value }))} className="mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
                                                <option value="">{t("common.messages.pleaseSelect")}</option>
                                                <option value="male">{genderLabels.male}</option>
                                                <option value="female">{genderLabels.female}</option>
                                                <option value="other">{genderLabels.other}</option>
                                            </select>
                                        </label>
                                    </div>
                                    {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
                                    <div className="flex flex-wrap justify-end gap-3">
                                        <button type="button" disabled={isSaving} onClick={closeForm} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-bold text-slate-700 disabled:opacity-60">{t("common.actions.cancel")}</button>
                                        <button type="submit" disabled={isSaving} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60">{t(isSaving ? "userPage.children.saving" : "userPage.children.submit")}</button>
                                    </div>
                                </form>
                            )}
                            {!isParentConfirmed && <button type="button" onClick={closeForm} className="mt-4 text-sm font-semibold text-slate-600 underline">{t("common.actions.cancel")}</button>}
                        </div>
                    )}
                </>
            )}
        </section>
    );
}
