export type ParsedTransaction = {
  amount: number;
  merchant: string;
  paymentApp: string;
};

const PATTERNS = [
  // GPay: "Paid ₹500 to Starbucks"
  {
    regex: /Paid ₹([\d,]+(?:\.\d{2})?) to (.*)/i,
    amountIdx: 1,
    merchantIdx: 2
  },
  // Generic: "Transaction of ₹1,200 at Amazon"
  {
    regex: /Transaction of ₹([\d,]+(?:\.\d{2})?) at (.*)/i,
    amountIdx: 1,
    merchantIdx: 2
  },
  // PhonePe/Generic: "Sent ₹250 to John Doe"
  {
    regex: /Sent ₹([\d,]+(?:\.\d{2})?) to (.*)/i,
    amountIdx: 1,
    merchantIdx: 2
  },
  // Banking: "Debited ₹120.00 for Netflix"
  {
    regex: /Debited ₹([\d,]+(?:\.\d{2})?) for (.*)/i,
    amountIdx: 1,
    merchantIdx: 2
  },
  // HDFC/Bank SMS: "Spent Rs.500.00 at AMAZON"
  {
    regex: /Spent Rs\.([\d,]+(?:\.\d{2})?) at (.*)/i,
    amountIdx: 1,
    merchantIdx: 2
  },
  // ICICI/Bank SMS: "Dear Customer, txn of INR 1,200.00 done on Card"
  {
    regex: /txn of INR ([\d,]+(?:\.\d{2})?) done on (.*)/i,
    amountIdx: 1,
    merchantIdx: 2
  },
  // Paytm: "Payment of ₹150 to BigBasket"
  {
    regex: /Payment of ₹([\d,]+(?:\.\d{2})?) to (.*)/i,
    amountIdx: 1,
    merchantIdx: 2
  },
  // SBI: "A/c *1234 debited for Rs 500.0 via UPI Ref 1234..."
  {
    regex: /debited for Rs ([\d,]+(?:\.\d{2})?) via .* to (.*)/i,
    amountIdx: 1,
    merchantIdx: 2
  },
  // Axis: "Transaction of Rs. 150.00 on Axis Bank Card XX1234 at Amazon"
  {
    regex: /Transaction of Rs\. ([\d,]+(?:\.\d{2})?) on .* at (.*)/i,
    amountIdx: 1,
    merchantIdx: 2
  },
  // Kotak: "Rs. 250.00 spent on Kotak Bank Card ending 1234 at Zomato"
  {
    regex: /Rs\. ([\d,]+(?:\.\d{2})?) spent on .* at (.*)/i,
    amountIdx: 1,
    merchantIdx: 2
  },
  // Generic UPI: "UPI: ₹100.00 paid to merchant@upi. Ref: 12345678"
  {
    regex: /UPI: ₹([\d,]+(?:\.\d{2})?) paid to (.*)\. Ref:/i,
    amountIdx: 1,
    merchantIdx: 2
  },
  // Cred: "Payment of ₹1,000 to ... via CRED"
  {
    regex: /Payment of ₹([\d,]+(?:\.\d{2})?) to (.*) via CRED/i,
    amountIdx: 1,
    merchantIdx: 2
  },
  // IDFC: "Txn: ₹299.00 on IDFC FIRST Bank Card ... at Netflix"
  {
    regex: /Txn: ₹([\d,]+(?:\.\d{2})?) on .* at (.*)/i,
    amountIdx: 1,
    merchantIdx: 2
  }
];

export function parseNotification(text: string, appName: string): ParsedTransaction | null {
  for (const pattern of PATTERNS) {
    const match = text.match(pattern.regex);
    if (match) {
      const rawAmount = match[pattern.amountIdx].replace(/,/g, "");
      const amount = parseFloat(rawAmount);
      let merchant = match[pattern.merchantIdx].trim();

      // Clean up merchant name (e.g. remove trailing periods or "successful")
      merchant = merchant.replace(/\.? successful$/i, "").replace(/\.$/, "");

      if (!isNaN(amount) && amount > 0) {
        return {
          amount,
          merchant: merchant || "Unknown Merchant",
          paymentApp: appName
        };
      }
    }
  }

  return null;
}
