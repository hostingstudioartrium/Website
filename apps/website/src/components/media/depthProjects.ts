export type DepthProject = {
  id: string;
  name: string;
};

// The first project is the one shown when the page opens.
export const depthProjects: DepthProject[] = [
  { id: "food-programme", name: "World Food Programme" },
  { id: "punjab-textile", name: "Punjab, Bharat Tex 2026" },
  { id: "himachal", name: "Himachal Pradesh" },
  { id: "ladakh", name: "Ladakh" },
  { id: "punjab-heritage", name: "Viksit Punjab" },
  { id: "rajasthan", name: "Rajasthan" },
  { id: "restofair", name: "Restofair India" },
];
