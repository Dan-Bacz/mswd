const officerCategoryColors = [
  { ink: "#0A3265", header: "from-[#0A3265] to-[#1763AB]", bar: "bg-blue-600" },
  { ink: "#064840", header: "from-[#064840] to-[#087F75]", bar: "bg-teal-600" },
  { ink: "#37235D", header: "from-[#37235D] to-[#6D3E9D]", bar: "bg-violet-600" },
  { ink: "#76341C", header: "from-[#76341C] to-[#A8480D]", bar: "bg-orange-600" },
];

export function officerCategoryColor(index: number) {
  return officerCategoryColors[Math.max(0, index) % officerCategoryColors.length];
}
