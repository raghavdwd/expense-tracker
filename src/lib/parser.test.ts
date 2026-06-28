import { describe, it, expect } from "bun:test"
import { parseMessage } from "./parser"

describe("parseMessage: amount formats", () => {
  it("basic integer", () => {
    expect(parseMessage("spent 500 on ola")!.amount).toBe(500)
  })

  it("₹ prefix", () => {
    expect(parseMessage("₹250 for chai")!.amount).toBe(250)
  })

  it("Rs prefix", () => {
    expect(parseMessage("Rs 1,200 on swiggy")!.amount).toBe(1200)
  })

  it("rs prefix lowercase", () => {
    expect(parseMessage("rs 300 metro")!.amount).toBe(300)
  })

  it("Rs. with dot", () => {
    expect(parseMessage("Rs. 500 uber")!.amount).toBe(500)
  })

  it("k suffix", () => {
    expect(parseMessage("1.5k uber")!.amount).toBe(1500)
  })

  it("K suffix uppercase", () => {
    expect(parseMessage("2K on dinner")!.amount).toBe(2000)
  })

  it("lakh suffix", () => {
    expect(parseMessage("2 lakh in sip")!.amount).toBe(200000)
  })

  it("l suffix", () => {
    expect(parseMessage("5l for mutual fund")!.amount).toBe(500000)
  })

  it("L suffix uppercase", () => {
    expect(parseMessage("3L car")!.amount).toBe(300000)
  })

  it("comma in number", () => {
    expect(parseMessage("spent 1,250 on shopping")!.amount).toBe(1250)
  })

  it("500rs format", () => {
    expect(parseMessage("500rs for blinkit")!.amount).toBe(500)
  })

  it("decimal amount", () => {
    expect(parseMessage("99.50 on chai")!.amount).toBe(99.5)
  })

  it("₹ + comma + decimal", () => {
    expect(parseMessage("₹1,234.56 on amazon")!.amount).toBe(1234.56)
  })

  it("picks first amount when multiple present", () => {
    const r = parseMessage("500 on ola and 200 on chai")
    expect(r!.amount).toBe(500)
    expect(r!.category).toBe("travel")
  })
})

describe("parseMessage: income detection", () => {
  it("salary", () => {
    expect(parseMessage("salary credited 50000")!.type).toBe("income")
  })

  it("credited", () => {
    expect(parseMessage("5000 credited")!.type).toBe("income")
  })

  it("received", () => {
    expect(parseMessage("received 1000 from client")!.type).toBe("income")
  })

  it("cashback", () => {
    expect(parseMessage("got cashback 250 on amazon")!.type).toBe("income")
  })

  it("refund", () => {
    expect(parseMessage("refund 1200 from zomato")!.type).toBe("income")
  })

  it("income keyword", () => {
    expect(parseMessage("income 3000 freelance")!.type).toBe("income")
  })
})

describe("parseMessage: category inference", () => {
  it("travel via ola", () => {
    expect(parseMessage("500 on ola")!.category).toBe("travel")
  })

  it("food via swiggy", () => {
    expect(parseMessage("300 swiggy")!.category).toBe("food")
  })

  it("groceries via blinkit", () => {
    expect(parseMessage("800 on blinkit")!.category).toBe("groceries")
  })

  it("luxuries via netflix", () => {
    expect(parseMessage("spent 200 on netflix")!.category).toBe("luxuries")
  })

  it("investments via sip", () => {
    expect(parseMessage("sip 10000")!.category).toBe("investments")
  })

  it("utilities via electricity", () => {
    expect(parseMessage("paid 1500 electricity bill")!.category).toBe("utilities")
  })

  it("health via medicine", () => {
    expect(parseMessage("medicine 500")!.category).toBe("health")
  })

  it("entertainment via game", () => {
    expect(parseMessage("500 on game")!.category).toBe("entertainment")
  })

  it("first keyword wins (ola before uber)", () => {
    expect(parseMessage("ola uber 500")!.category).toBe("travel")
  })

  it("falls back to other for unknown", () => {
    expect(parseMessage("100 on something random")!.category).toBe("other")
  })
})

describe("parseMessage: note cleaning", () => {
  it("removes filler words", () => {
    expect(parseMessage("spent 300 on zomato")!.note).toBe("zomato")
  })

  it("removes amount from note", () => {
    expect(parseMessage("500 metro")!.note).toBe("metro")
  })

  it("keeps meaningful description", () => {
    expect(parseMessage("paid 200 for chai at shop")!.note).toBe("chai at shop")
  })
})

describe("parseMessage: edge cases", () => {
  it("empty string returns null", () => {
    expect(parseMessage("")).toBeNull()
  })

  it("whitespace only returns null", () => {
    expect(parseMessage("   ")).toBeNull()
  })

  it("no amount returns null", () => {
    expect(parseMessage("ola uber")).toBeNull()
  })

  it("mixed case", () => {
    const r = parseMessage("SpEnT 500 On OlA")
    expect(r!.amount).toBe(500)
    expect(r!.category).toBe("travel")
  })

  it("just a number", () => {
    const r = parseMessage("500")
    expect(r!.amount).toBe(500)
    expect(r!.category).toBe("other")
  })

  it("number with no keywords", () => {
    const r = parseMessage("100")
    expect(r!.category).toBe("other")
    expect(r!.type).toBe("expense")
  })

  it("long text with keywords", () => {
    const r = parseMessage("i spent around 1500 rupees on uber yesterday for going to office")
    expect(r!.amount).toBe(1500)
    expect(r!.category).toBe("travel")
  })

  it("note falls back to original when all words stripped", () => {
    const r = parseMessage("spent 500 on ola")
    expect(r!.note).toBe("ola")
  })

  it("income with category", () => {
    const r = parseMessage("refund 200 on amazon")
    expect(r!.type).toBe("income")
    expect(r!.category).toBe("luxuries")
  })
})
