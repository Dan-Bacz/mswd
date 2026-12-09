"use client";

import Link from "next/link";
import { BeneficiaryIdFields } from "@/components/beneficiaries/beneficiary-id-fields";
import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, LoaderCircle, Save } from "lucide-react";
import { createBeneficiaryAction, type BeneficiaryActionState } from "@/app/actions/mswd";
import { VawcFieldsOnly } from "@/components/beneficiaries/category-fields-only";
import type { RegistryCategory, RegistryOfficer } from "@/components/admin/beneficiary-registry";

const initialState: BeneficiaryActionState = { ok: true, message: "" };
const input = "w-full border-0 border-b border-black bg-transparent px-1 py-1 text-[11px] text-black outline-none focus:border-blue-700 focus:ring-0";
const box = "border border-black";
const small = "text-[10px] leading-tight text-black";

function Field({ name, label, type = "text", required = false, className = "" }: { name: string; label?: string; type?: string; required?: boolean; className?: string }) {
  return <label className={`block ${small} ${className}`}><span>{label}{required ? " *" : ""}</span><input name={name} type={type} required={required} className={input} /></label>;
}

function Area({ name, label, rows = 3, required = false, className = "" }: { name: string; label?: string; rows?: number; required?: boolean; className?: string }) {
  return <label className={`block ${small} ${className}`}><span>{label}{required ? " *" : ""}</span><textarea name={name} rows={rows} required={required} className="mt-0.5 block w-full resize-none border border-black bg-transparent p-1 text-[11px] outline-none focus:border-blue-700" /></label>;
}

function Check({ name, value, label }: { name: string; value?: string; label: string }) {
  return <label className="inline-flex items-center gap-1 text-[10px] leading-tight text-black"><input type="checkbox" name={name} value={value ?? label} className="h-3 w-3 rounded-none border-black accent-black" />{label}</label>;
}

function Radio({ name, value, label }: { name: string; value: string; label: string }) {
  return <label className="inline-flex items-center gap-1 text-[10px] leading-tight text-black"><input type="radio" name={name} value={value} className="h-3 w-3 border-black accent-black" />{label}</label>;
}

function Line({ children }: { children: React.ReactNode }) { return <div className="flex min-h-7 items-end border-b border-black px-1 py-1">{children}</div>; }

function Title({ children }: { children: React.ReactNode }) { return <div className="border border-black bg-[#dedede] px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-black">{children}</div>; }

function Header({ page }: { page: number }) {
  return <header className="border-b-2 border-black pb-2 text-black"><div className="grid grid-cols-[1fr_1.8fr_1fr] items-center gap-2"><div className="text-[8px] font-bold leading-tight">REPUBLIC OF THE PHILIPPINES<br />MUNICIPALITY OF MAHAYAG<br />MUNICIPAL SOCIAL WELFARE AND DEVELOPMENT</div><div className="text-center text-2xl font-black tracking-wide">INTAKE FORM</div><div className="justify-self-end border border-black bg-yellow-200 px-2 py-1 text-[9px] font-bold">CONFIDENTIAL</div></div><div className="mt-1 flex justify-between text-[9px]"><span>Annex D — VAWC/VAW Intake Form</span><span>Page {page} of 5</span></div></header>;
}

function Page({ number, children }: { number: number; children: React.ReactNode }) {
  return <section className="mx-auto min-h-[1100px] w-full max-w-[900px] border border-black bg-white p-3 text-black sm:p-5"><Header page={number} />{children}</section>;
}

function NameTable({ prefix, title, required = false }: { prefix: string; title: string; required?: boolean }) {
  return <div className="mt-2"><p className="text-[10px] font-bold">{title}{required ? " *" : ""}</p><div className="grid grid-cols-2 gap-2 border border-black p-2 sm:grid-cols-4"><Field name={`${prefix}LastName`} label="Last Name" required={required} /><Field name={`${prefix}FirstName`} label="First Name" required={required} /><Field name={`${prefix}MiddleName`} label="Middle Name" required={required} /><Field name={`${prefix}Extension`} label="Extension" /><Field name={`${prefix}Alias`} label="Others / Alias / Nickname" className="sm:col-span-4" /></div></div>;
}

function Choices({ title, children }: { title: string; children: React.ReactNode }) { return <div className="border border-black p-2"><p className="mb-1 text-[10px] font-bold">{title}</p><div className="flex flex-wrap gap-x-4 gap-y-2">{children}</div></div>; }

export function VawcOfficialForm({ category, page }: { category: RegistryCategory; page?: number }) {
  return <div className="space-y-3">
    <div data-vawc-page="1" hidden={page !== undefined && page !== 1}>
    <Page number={1}>
      <div className="mt-3 border border-black p-2 text-[9px] leading-tight"><b>Instructions:</b> Please fill out all applicable fields. Write legibly and provide complete and accurate information. Fields marked with an asterisk are required by the system.</div>
      <Title>A. Administrative Information</Title>
      <div className="grid grid-cols-2 border-x border-black sm:grid-cols-3"><Line><Field name="vawcIntakeDate" label="1. Date of Intake / Interview" type="date" required /></Line><Line><Field name="vawcClientCode" label="6. Client Code" /></Line><Line><Field name="vawcIncidentNumber" label="7. Incident No." /></Line></div>
      <div className="border border-black p-2"><p className="text-[10px] font-bold">2. Intake / Interview By</p><div className="grid gap-2 sm:grid-cols-4"><Field name="vawcInterviewedBy" label="First Name" required /><Field name="vawcInterviewerMiddleName" label="Middle Name" /><Field name="vawcInterviewedByLastName" label="Last Name" /><Field name="vawcInterviewerExtension" label="Extension" /></div><div className="mt-2 grid gap-2 sm:grid-cols-2"><Field name="vawcInterviewerPosition" label="3. Position / Job Title" /><Field name="vawcHandlingOrganization" label="4. Handling Organization" required /><Field name="vawcOfficeAddress" label="5. Office Address" /></div></div>
      <div className="border border-black p-2"><p className="mb-1 text-[10px] font-bold">How was the case reported?</p><div className="flex flex-wrap gap-4"><Radio name="vawcReportingType" value="victim" label="Reported by victim-survivor" /><Radio name="vawcReportingType" value="companion" label="Reported by companion; victim-survivor present" /><Radio name="vawcReportingType" value="informant" label="Reported by informant; victim-survivor not present" /></div><div className="mt-2 grid gap-2 sm:grid-cols-3"><Field name="vawcInformantName" label="8. Name of Informant" /><Field name="vawcInformantRelationship" label="9. Relationship to victim-survivor" /><Field name="vawcInformantContact" label="10. Contact Information" /></div></div>
      <Title>B. Victim-Survivor Information</Title>
      <NameTable prefix="vawcVictim" title="11. Name of Victim-Survivor" required />
      <div className="mt-2 grid gap-2 sm:grid-cols-3"><Choices title="12. Sex assigned at birth"><Radio name="sex" value="MALE" label="Male" /><Radio name="sex" value="FEMALE" label="Female" /><Radio name="sex" value="INTERSEX" label="Intersex" /></Choices><Choices title="13. SOGIE"><Radio name="vawcVictimSogie" value="no" label="No" /><Radio name="vawcVictimSogie" value="yes" label="Yes, specify" /><Radio name="vawcVictimSogie" value="none" label="Does not want to identify" /></Choices><Field name="vawcVictimBirthdate" label="14. Birthdate" type="date" required /></div>
      <div className="mt-2 grid gap-2 border border-black p-2 sm:grid-cols-3"><Field name="vawcVictimPlaceOfBirthCity" label="15. Place of Birth — City / Municipality" /><Field name="vawcVictimPlaceOfBirthProvince" label="Province" /><Field name="vawcVictimPlaceOfBirthRegion" label="Region" /></div>
      <div className="mt-2 grid gap-2 sm:grid-cols-3"><Field name="vawcVictimAge" label="16. Age" type="number" required /><Field name="vawcVictimGuardian" label="17. Parent / Guardian name and contact" className="sm:col-span-2" /><Field name="vawcVictimChildStatus" label="17a. Child status" /></div>
    </Page></div>

    <div data-vawc-page="2" hidden={page !== undefined && page !== 2}>
    <Page number={2}>
      <Title>B. Victim-Survivor Information (continued)</Title>
      <div className="mt-2 grid gap-2 sm:grid-cols-2"><Choices title="18. Current Civil Status"><Radio name="vawcVictimCivilStatus" value="Single" label="Single" /><Radio name="vawcVictimCivilStatus" value="Legally married" label="Legally married" /><Radio name="vawcVictimCivilStatus" value="Live-in partner" label="Consensual common law / live-in partner" /><Radio name="vawcVictimCivilStatus" value="Legally separated" label="Legally separated" /><Radio name="vawcVictimCivilStatus" value="Separated in fact" label="Separated in fact" /><Radio name="vawcVictimCivilStatus" value="Widowed" label="Widowed" /><Radio name="vawcVictimCivilStatus" value="Annulled" label="Annulled" /></Choices><Choices title="19. Educational Attainment"><Radio name="vawcVictimEducation" value="No formal education" label="No formal education" /><Radio name="vawcVictimEducation" value="Elementary" label="Elementary" /><Radio name="vawcVictimEducation" value="Junior high" label="Junior high" /><Radio name="vawcVictimEducation" value="Senior high / graduate" label="Senior high / graduate" /><Radio name="vawcVictimEducation" value="Technical / vocational" label="Technical / vocational" /><Radio name="vawcVictimEducation" value="College / graduate" label="College / graduate" /><Radio name="vawcVictimEducation" value="Post graduate" label="Post graduate" /></Choices></div>
      <div className="mt-2 grid gap-2 sm:grid-cols-3"><Field name="vawcVictimNationality" label="20. Nationality" required /><Field name="vawcVictimEthnicity" label="21. Ethnicity" required /><Field name="vawcVictimOccupation" label="22. Main Occupation" required /><Field name="vawcVictimMonthlyIncome" label="23. Monthly Income" type="number" /><Field name="vawcVictimEmployment" label="24. Employment Status" required /><Field name="vawcVictimMigratoryStatus" label="25. Migratory Status" required /></div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2"><Choices title="26. Religion"><Radio name="vawcVictimReligionDetails" value="Roman Catholic" label="Roman Catholic" /><Radio name="vawcVictimReligionDetails" value="Islam" label="Islam" /><Radio name="vawcVictimReligionDetails" value="Evangelicals" label="Evangelicals" /><Radio name="vawcVictimReligionDetails" value="Protestant" label="Protestant" /><Radio name="vawcVictimReligionDetails" value="Iglesia ni Cristo" label="Iglesia ni Cristo" /><Radio name="vawcVictimReligionDetails" value="Others" label="Others, specify" /></Choices><div className="border border-black p-2"><p className="text-[10px] font-bold">27. Current Address</p><div className="grid gap-2 sm:grid-cols-2"><Field name="vawcVictimCurrentAddress" label="Complete Address" required /><Field name="address" label="Address used for profile" required /><Field name="barangay" label="Barangay" required /></div></div></div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2"><Choices title="28. Internally displaced?"><Radio name="vawcInternallyDisplaced" value="No" label="No" /><Radio name="vawcInternallyDisplaced" value="Yes" label="Yes" /></Choices><Choices title="29. Person with Disability (PWD)?"><Radio name="vawcIsPwd" value="No" label="No" /><Radio name="vawcIsPwd" value="Yes" label="Yes, specify" /><Check name="vawcDisabilityType" value="Deaf or hard of hearing" label="Deaf / Hard of Hearing" /><Check name="vawcDisabilityType" value="Visual" label="Visual" /><Check name="vawcDisabilityType" value="Physical" label="Physical" /><Check name="vawcDisabilityType" value="Other" label="Other" /></Choices></div>
      <div className="mt-2 border border-black p-2"><Field name="vawcVictimContact" label="30. Contact Information of Victim-Survivor" /></div>
    </Page></div>

    <div data-vawc-page="3" hidden={page !== undefined && page !== 3}>
    <Page number={3}>
      <Title>C. Details of the Incident</Title>
      <div className="mt-2 grid gap-2 sm:grid-cols-2"><Choices title="31. Type of Violence — Intimate partner violence against women and children"><Check name="vawcIncidentType" value="Physical violence" label="Physical" /><Check name="vawcIncidentType" value="Sexual violence" label="Sexual" /><Check name="vawcIncidentType" value="Psychological violence" label="Psychological" /><Check name="vawcIncidentType" value="Economic violence" label="Economic" /></Choices><Choices title="Rape"><Check name="vawcIncidentType" value="Rape by sexual intercourse" label="Rape by sexual intercourse" /><Check name="vawcIncidentType" value="Rape by sexual assault" label="Rape by sexual assault" /><Check name="vawcIncidentType" value="Incest" label="Incest" /><Check name="vawcIncidentType" value="Statutory rape" label="Statutory rape" /><Check name="vawcIncidentType" value="Marital rape" label="Marital rape" /></Choices><Choices title="Trafficking in persons"><Check name="vawcIncidentType" value="Sexual exploitation" label="Sexual exploitation" /><Check name="vawcIncidentType" value="Online sexual exploitation" label="Online sexual exploitation" /><Check name="vawcIncidentType" value="Forced labor" label="Forced labor" /><Check name="vawcIncidentType" value="Sale or removal of organs" label="Sale / removal of organs" /><Check name="vawcIncidentType" value="Prostitution" label="Prostitution" /><Check name="vawcIncidentType" value="Others" label="Others, specify" /></Choices><Choices title="Sexual harassment"><Check name="vawcIncidentType" value="Verbal" label="Verbal" /><Check name="vawcIncidentType" value="Physical" label="Physical" /><Check name="vawcIncidentType" value="Sexual undertones" label="Objects / pictures / letters / notes with sexual undertones" /><Check name="vawcIncidentType" value="Others" label="Others, specify" /></Choices><Choices title="Child abuse, exploitation, discrimination"><Check name="vawcIncidentType" value="Child prostitution" label="Engage / facilitate / promote / attempt child prostitution" /><Check name="vawcIncidentType" value="Sexual intercourse or lascivious conduct" label="Sexual intercourse or lascivious conduct" /><Check name="vawcIncidentType" value="Others" label="Others, specify" /></Choices><Choices title="Gender-based streets and public spaces sexual harassment"><Check name="vawcIncidentType" value="Catcalling or wolf-whistling" label="Catcalling / Wolf-whistling" /><Check name="vawcIncidentType" value="Slurs" label="Misogynistic / transphobic / homophobic / sexist slurs" /><Check name="vawcIncidentType" value="Public masturbation or flashing" label="Public masturbation / flashing" /><Check name="vawcIncidentType" value="Groping" label="Groping" /><Check name="vawcIncidentType" value="Stalking" label="Stalking / cyberstalking" /><Check name="vawcIncidentType" value="Others" label="Others, specify" /></Choices></div>
      <div className="mt-2 border border-black p-2"><div className="grid gap-2 sm:grid-cols-4"><Check name="vawcIncidentType" value="Photo and video voyeurism" label="Photo and video voyeurism" /><Check name="vawcIncidentType" value="Child pornography" label="Child pornography" /><Check name="vawcIncidentType" value="Acts of lasciviousness" label="Acts of lasciviousness" /><Check name="vawcIncidentType" value="Concubinage" label="Concubinage" /></div><Field name="vawcIncidentOtherCategory" label="Others, specify" /></div>
    </Page></div>

    <div data-vawc-page="4" hidden={page !== undefined && page !== 4}>
    <Page number={4}>
      <Title>C. Details of the Incident (continued)</Title>
      <div className="mt-2 border border-black p-2"><Area name="vawcIncidentDescription" label="32. Description of the Incident" rows={16} required /><p className="mt-1 text-[9px] italic">Please describe what happened, including the sequence of events and other relevant details.</p></div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2"><Field name="vawcIncidentDate" label="33. Date of the Incident" type="date" required /><Field name="vawcIncidentTime" label="34. Time of the Incident" type="time" /></div>
      <div className="mt-2 border border-black p-2"><p className="text-[10px] font-bold">35. Geographic Location of the Incident</p><div className="grid gap-2 sm:grid-cols-3"><Field name="vawcIncidentLocation" label="Barangay / Complete location" required /><Field name="vawcIncidentLocationCity" label="City / Municipality" /><Field name="vawcIncidentLocationProvince" label="Province" /></div></div>
      <Choices title="36. Type of Place of Incident"><Check name="vawcIncidentPlaceType" value="Conjugal home" label="Conjugal Home" /><Check name="vawcIncidentPlaceType" value="School" label="School" /><Check name="vawcIncidentPlaceType" value="Victim's home" label="Victim's Home" /><Check name="vawcIncidentPlaceType" value="Workplace" label="Workplace" /><Check name="vawcIncidentPlaceType" value="Perpetrator's home" label="Perpetrator's Home" /><Check name="vawcIncidentPlaceType" value="PUV" label="PUV" /><Check name="vawcIncidentPlaceType" value="Mall or hotel" label="Malls / Hotels" /><Check name="vawcIncidentPlaceType" value="Evacuation area" label="Evacuation area" /><Check name="vawcIncidentPlaceType" value="Other public space" label="Other public spaces" /><Field name="vawcIncidentPlaceOther" label="Specify" /></Choices>
      <div className="mt-2 grid gap-2 sm:grid-cols-2"><Choices title="37. Was the incident perpetrated via electronic means?"><Radio name="vawcElectronicMeans" value="No" label="No" /><Radio name="vawcElectronicMeans" value="Yes" label="Yes" /><Field name="vawcElectronicMedium" label="Specify medium" /></Choices><Choices title="38. Was the incident a result of a harmful traditional practice?"><Radio name="vawcHarmfulTraditionalPractice" value="No" label="No" /><Radio name="vawcHarmfulTraditionalPractice" value="Yes" label="Yes" /><Field name="vawcHarmfulTraditionalPracticeDetails" label="Specify practice" /></Choices></div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2"><Choices title="39. Did incident happen in conflict area?"><Radio name="vawcConflictArea" value="No" label="No" /><Radio name="vawcConflictArea" value="Yes" label="Yes" /><Check name="vawcConflictDetails" value="Insurgency" label="Insurgency" /><Check name="vawcConflictDetails" value="Violent extremism" label="Violent extremism" /><Check name="vawcConflictDetails" value="Tribal violence" label="Tribal violence" /><Check name="vawcConflictDetails" value="Political violence" label="Political violence" /><Check name="vawcConflictDetails" value="Rido" label="Rido" /><Field name="vawcConflictDetailsOther" label="Others, specify" /></Choices><Choices title="40. Did incident happen in calamity area?"><Radio name="vawcCalamityArea" value="No" label="No" /><Radio name="vawcCalamityArea" value="Yes" label="Yes" /><Field name="vawcCalamityDetails" label="Human-induced disaster / Natural hazard, specify" /></Choices></div>
    </Page></div>

    <div data-vawc-page="5" hidden={page !== undefined && page !== 5}>
    <Page number={5}>
      <Title>D. Alleged Perpetrator Information</Title>
      <NameTable prefix="vawcPerpetrator" title="41. Name" required />
      <div className="mt-2 grid gap-2 sm:grid-cols-3"><Choices title="42. Sex"><Radio name="vawcPerpetratorSex" value="Male" label="Male" /><Radio name="vawcPerpetratorSex" value="Female" label="Female" /></Choices><Field name="vawcPerpetratorBirthdate" label="43. Birthdate" type="date" /><Field name="vawcPerpetratorAge" label="45. Age" type="number" /></div>
      <div className="mt-2 grid gap-2 border border-black p-2 sm:grid-cols-3"><Field name="vawcPerpetratorPlaceOfBirthCity" label="44. Place of Birth — City / Municipality" /><Field name="vawcPerpetratorPlaceOfBirthProvince" label="Province" /><Field name="vawcPerpetratorPlaceOfBirthRegion" label="Region" /></div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2"><Field name="vawcPerpetratorGuardian" label="46. If minor: Parent / Guardian name and contact" /><Field name="vawcPerpetratorNationality" label="47. Nationality" /><Field name="vawcPerpetratorOccupation" label="48. Main Occupation" /><Field name="vawcPerpetratorReligion" label="49. Religion" /></div>
      <div className="mt-2 border border-black p-2"><p className="text-[10px] font-bold">50. Current Address</p><div className="grid gap-2 sm:grid-cols-3"><Field name="vawcPerpetratorAddress" label="Complete address" required /><Field name="vawcPerpetratorAddressBarangay" label="Barangay" /><Field name="vawcPerpetratorAddressProvince" label="Province" /></div></div>
      <Choices title="51. Relationship of Perpetrator to Victim-Survivor"><Check name="vawcPerpetratorRelationship" value="Current or former spouse or partner" label="Current / former spouse or partner" /><Check name="vawcPerpetratorRelationship" value="Dating relationship" label="Current / former fiancée / dating relationship" /><Check name="vawcPerpetratorRelationship" value="Neighbor or peer" label="Neighbor / peer / coworker / classmate" /><Check name="vawcPerpetratorRelationship" value="Immediate family" label="Immediate family member" /><Check name="vawcPerpetratorRelationship" value="Stepfamily" label="Stepfamily member" /><Check name="vawcPerpetratorRelationship" value="Other relative" label="Other relative" /><Check name="vawcPerpetratorRelationship" value="Employer or manager" label="Employer / manager / supervisor" /><Check name="vawcPerpetratorRelationship" value="Teacher or professor" label="Teacher / instructor / professor" /><Check name="vawcPerpetratorRelationship" value="Community leader" label="Community leader / worker" /><Check name="vawcPerpetratorRelationship" value="Stranger" label="Stranger" /><Check name="vawcPerpetratorRelationship" value="Unknown" label="Unknown" /><Field name="vawcPerpetratorRelationshipOther" label="Specify" /></Choices>
      <div className="mt-2 border border-black p-2 text-[10px]"><p>If applicable, indicate the actor and context:</p><div className="mt-2 flex flex-wrap gap-4"><Radio name="vawcActorType" value="State Actor" label="State Actor" /><Radio name="vawcActorType" value="Non-State Actor" label="Non-State Actor" /><Radio name="vawcContext" value="Conflict area" label="Conflict area" /><Radio name="vawcContext" value="Calamity area" label="Calamity area" /></div><div className="mt-8 grid gap-6 sm:grid-cols-2"><div className="border-t border-black pt-1 text-center">Signature of Interviewer</div><div className="border-t border-black pt-1 text-center">Date</div></div></div>
    </Page></div>
    <p className="mx-auto max-w-[900px] text-xs text-slate-600">Category: {category.name}</p>
  </div>;
}

export function VawcIntakePageForm({ category, officers, officerMode, backHref }: { category: RegistryCategory; officers: RegistryOfficer[]; officerMode: boolean; backHref: string }) {
  const [state, formAction, pending] = useActionState(createBeneficiaryAction, initialState);
  const [step, setStep] = useState(1);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.saved) window.location.assign(backHref); }, [backHref, state.saved]);
  useEffect(() => {
    if (formRef.current) {
      formRef.current.noValidate = true;
      let marker = formRef.current.elements.namedItem("wizardCompleted") as HTMLInputElement | null;
      if (!marker) {
        marker = document.createElement("input");
        marker.type = "hidden";
        marker.name = "wizardCompleted";
        formRef.current.appendChild(marker);
      }
      marker.value = step === 2 ? "yes" : "no";
    }
  }, [step]);
  function nextStep() {
    if (formRef.current && !formRef.current.reportValidity()) return;
    const marker = formRef.current?.elements.namedItem("wizardCompleted") as HTMLInputElement | null;
    if (marker) marker.value = "yes";
    setStep(2);
  }
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (step !== 2) {
      event.preventDefault();
      event.stopPropagation();
      setStep(2);
    }
  }
  const steps = [1, 2];
  return <div className="mx-auto max-w-6xl space-y-5"><Link href={backHref} className="inline-flex items-center gap-2 text-sm font-semibold text-[#405B80]"><ArrowLeft className="h-4 w-4" />Back to beneficiaries</Link><header className="rounded-2xl border border-[#D9E5F5] bg-white p-5 shadow-sm sm:p-7"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0B4599]">Beneficiary registry</p><h1 className="mt-2 text-2xl font-bold text-[#12335F]">New {category.name} beneficiary</h1><p className="mt-2 text-sm text-[#6480A9]">Complete all VAWC/VAW intake fields in Step 1, then review Step 2 before submitting.</p></header><div className="rounded-2xl border border-[#D9E5F5] bg-white p-3 shadow-sm sm:p-5"><div className="mb-5 grid grid-cols-2 gap-3">{steps.map((item) => <div key={item}><div className={`mb-2 h-1 rounded-full ${step >= item ? "bg-[#0645AD]" : "bg-[#E8EDF4]"}`} /><p className={`text-[10px] font-semibold sm:text-xs ${step === item ? "text-[#0645AD]" : "text-[#91A0B5]"}`}>{item === 2 ? "Supporting documents" : "All intake fields"}</p></div>)}</div><form ref={formRef} action={formAction} encType="multipart/form-data" noValidate onSubmit={handleSubmit}><input type="hidden" name="categoryId" value={category.id} />{!state.ok && <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{state.message}</div>}<div hidden={step !== 1}><VawcFieldsOnly category={category} /></div><section hidden={step !== 2} className="mx-auto max-w-[900px] rounded-xl border border-[#E4EAF3] bg-[#F8FAFE] p-5 sm:p-7"><h2 className="text-lg font-bold text-[#0B1A3E]">Supporting documents &amp; valid IDs</h2><p className="mt-1 text-sm text-[#7184A0]">Add the beneficiary&apos;s profile photo and valid ID images. Admin and officers use this same document step.</p><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="block text-sm text-[#172B4D]">Capture profile photo (optional)<input name="profileImageCapture" type="file" accept="image/jpeg,image/png,image/webp" capture="user" className="mt-1.5 h-11 w-full rounded-lg border border-[#DCE3EE] bg-white px-3 py-2 text-xs" /></label><label className="block text-sm text-[#172B4D]">Upload profile photo (optional)<input name="profileImageUpload" type="file" accept="image/jpeg,image/png,image/webp" className="mt-1.5 h-11 w-full rounded-lg border border-[#DCE3EE] bg-white px-3 py-2 text-xs" /></label>{!officerMode && <label className="block text-sm text-[#172B4D] sm:col-span-2">Assigned officer<select name="assignedOfficerId" defaultValue="" className="mt-1.5 h-11 w-full rounded-lg border border-[#DCE3EE] bg-white px-3 py-2 text-sm"><option value="">Unassigned</option>{officers.map((officer) => <option key={officer.id} value={officer.id}>{officer.name}</option>)}</select></label>}</div><BeneficiaryIdFields fieldErrors={state.fieldErrors} /></section><footer className="mx-auto mt-6 flex max-w-[900px] flex-wrap justify-between gap-3 border-t border-[#E8EDF4] pt-5"><Link href={backHref} className="inline-flex h-11 items-center rounded-lg border border-[#DCE3EE] px-5 text-sm font-semibold text-[#405B80]">Cancel</Link><div className="flex gap-3">{step > 1 && <button type="button" onClick={() => setStep((current) => current - 1)} disabled={pending} className="inline-flex h-11 items-center rounded-lg border border-[#DCE3EE] px-5 text-sm font-semibold text-[#405B80]">Back</button>}{step === 1 ? <button type="button" onClick={nextStep} disabled={pending} className="inline-flex h-11 items-center rounded-lg bg-[#0B1A3E] px-5 text-sm font-semibold text-white">Next</button> : <button type="submit" disabled={pending} className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#0B1A3E] px-5 text-sm font-semibold text-white">{pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{pending ? "Saving..." : "Save beneficiary"}</button>}</div></footer></form></div></div>;
}
