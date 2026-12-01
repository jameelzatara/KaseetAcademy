declare module "*.json" {
  const value: Array<{
    path: string;
    changefreq: "daily" | "weekly" | "monthly" | "yearly";
    priority: number;
  }>;

  export default value;
}