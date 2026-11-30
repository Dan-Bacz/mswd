import Image from "next/image";

export function MunicipalDocumentHeader() {
  return (
    <div className="text-center">
      <div className="relative mx-auto min-h-[96px] max-w-[720px] print:min-h-0">
        <div className="flex items-center justify-start gap-1 sm:absolute sm:left-0 sm:top-1 sm:gap-2 print:static print:mb-2 print:justify-center print:gap-3">
          <Image
            src="/images/municipal-seal.png"
            alt="Municipality of Mahayag seal"
            loading="eager"
            width={78}
            height={78}
            className="h-[62px] w-[62px] object-contain sm:h-[78px] sm:w-[78px] print:size-[14mm]"
          />
          <Image
            src="/images/bagong pilipinas.png"
            alt="Bagong Pilipinas logo"
            loading="eager"
            width={78}
            height={78}
            className="h-[62px] w-[62px] object-contain sm:h-[78px] sm:w-[78px] print:size-[14mm]"
          />
        </div>
        <div className="mx-auto max-w-[520px] pt-3 leading-[1.15] sm:pt-0 print:pt-0">
          <p className="text-[11px] font-medium sm:text-sm">Republic of the Philippines</p>
          <p className="text-[11px] font-medium sm:text-sm">Region IX-Zamboanga Peninsula</p>
          <p className="text-[11px] font-medium sm:text-sm">Province of Zamboanga del Sur</p>
          <p className="text-[12px] font-bold sm:text-base">Municipality of Mahayag</p>
          <p className="mt-1 text-[10px] italic text-[#0645AD] underline sm:text-xs">bagaslaoft@gmail.com</p>
        </div>
      </div>
      <div className="mx-auto mt-4 max-w-[720px] border-t border-[#111827] pt-2 print:mt-2">
        <p className="text-xs font-black uppercase tracking-[0.08em] sm:text-base">Municipal Social Welfare and Development Office</p>
      </div>
    </div>
  );
}
