import { describe, it, expect } from "vitest";
import { normDaysAr, normTimeAr } from "../cohortText.js";

describe("normDaysAr", () => {
  it("writes days one way", () => {
    expect(normDaysAr("احد ثلاثاء خميس")).toBe("الأحد والثلاثاء والخميس");
    expect(normDaysAr("اثنين -اربعاء")).toBe("الاثنين والأربعاء");
    expect(normDaysAr("الاثنين والاربعاء")).toBe("الاثنين والأربعاء");
    expect(normDaysAr("الأثنين والأربعاء")).toBe("الاثنين والأربعاء");
    expect(normDaysAr("السبت")).toBe("السبت");
  });
  it("leaves text it doesn't recognise as it is", () => {
    expect(normDaysAr("كل يوم سبت")).toBe("كل يوم سبت");
    expect(normDaysAr("")).toBe("");
  });
});

describe("normTimeAr", () => {
  it("unifies dashes and the time-of-day word", () => {
    expect(normTimeAr("6:00-8:00 مساءا")).toBe("6:00 – 8:00 مساءً");
    expect(normTimeAr("6:00 - 8:00 مساء")).toBe("6:00 – 8:00 مساءً");
    expect(normTimeAr("12:00 - 2:00 ظهرًا")).toBe("12:00 – 2:00 ظهراً");
    expect(normTimeAr("6:00 مساءً – 8:00 مساءً")).toBe("6:00 مساءً – 8:00 مساءً");
  });
  it("never adds a time-of-day word that wasn't there", () => {
    expect(normTimeAr("6:00-8:00")).toBe("6:00 – 8:00");
    expect(normTimeAr("بعد الظهر")).toBe("بعد الظهر");
    expect(normTimeAr(null)).toBeNull();
  });
});
