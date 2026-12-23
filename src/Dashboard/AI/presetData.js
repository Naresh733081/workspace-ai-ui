// Every preset is a plain sentence the backend rules understand. "Look up" entries end with a filter name on
// purpose: the value picker opens so the user picks from the real list, then presses Ask.
const quarterStarts = (today) => {
    const fyYear = today.getMonth() >= 3 ? today.getFullYear() : today.getFullYear() - 1;
    return [0, 1, 2, 3].map((n) => ({ n: n + 1, start: new Date(fyYear, 3 + 3 * n, 1) })).filter((q) => q.start <= today);
};

export const buildPresets = (today = new Date()) => ({
    "Look up": [
        ["Bill number", "Show bill "], ["CFMS bill no", "Show cfms bill no "], ["DDO", "Show bills for DDO "],
        ["HOA", "Show bills for HOA "], ["Execution dept", "Show bills for execution department "],
        ["Sanction dept", "Show bills for sanction department "], ["Scheme", "Show bills for scheme "],
        ["Fund type", "Show bills for fund type "], ["Bill type", "Show bills for bill type "],
        ["Vendor code", "Show bills for vendor "],
    ],
    Status: [
        ["Pending", "Show pending bills"], ["Approved, unpaid", "Show approved but unpaid bills"], ["Paid", "Show paid bills"],
        ["In process", "Show in process bills"], ["Approved", "Show approved bills"], ["Generated", "Show generated bills"],
        ["Unpaid above ₹10 lakh", "Show unpaid bills above 10 lakh"], ["Paid this month", "Show paid bills this month"],
        ["Unpaid last month", "Show unpaid bills last month"], ["How many pending", "How many bills are pending"],
    ],
    Amount: [
        ["Above ₹1 crore", "Show bills above 1 crore"], ["Above ₹50 lakh", "Show bills above 50 lakh"],
        ["Above ₹10 lakh", "Show bills above 10 lakh"], ["Below ₹1 lakh", "Show bills below 1 lakh"],
        ["Highest gross first", "Show bills highest gross amount first"], ["Lowest gross first", "Show bills lowest gross amount first"],
        ["Total unpaid amount", "Show total unpaid bills"], ["Total paid amount", "Show total paid bills"],
        ["Totals this month", "Show total bills this month"],
    ],
    When: [
        ["Today", "Show bills today"], ["Yesterday", "Show bills yesterday"], ["This week", "Show bills this week"],
        ["Last week", "Show bills last week"], ["This month", "Show bills this month"], ["Last month", "Show bills last month"],
        ["Last 30 days", "Show bills last 30 days"], ["Last 3 months", "Show bills last 3 months"],
        ...quarterStarts(today).map((q) => [`Quarter ${q.n}`, `Show bills in Q${q.n}`]),
    ],
    "Group by": [
        ["DDO", "Show bills by ddo"], ["District", "Show bills by district"], ["Execution dept", "Show bills by execution department"],
        ["Sanction dept", "Show bills by sanction department"], ["Scheme", "Show bills by scheme"],
        ["Fund type", "Show bills by fund type"], ["Bill type", "Show bills by bill type"], ["HOA", "Show bills by hoa"],
        ["Status", "Show bills by bill status"], ["Month", "Show bills by month"], ["Month + status", "Show monthly bills by bill status"],
        ["Unpaid by district", "Show unpaid bills by district"],
    ],
    "Top N": [
        ["Top 5 departments", "Show top 5 execution departments by gross amount"], ["Top 10 DDOs", "Show top 10 ddos by net amount"],
        ["Top 5 districts", "Show top 5 districts by bill count"], ["Top 5 schemes", "Show top 5 schemes by gross amount"],
        ["Top 5 sanction depts", "Show top 5 sanction departments by gross amount"], ["Top 5 by deduction", "Show top 5 districts by deduction"],
        ["Lowest 5 districts", "Show lowest 5 districts by bill count"], ["Top 5 unpaid districts", "Show top 5 districts by unpaid gross amount"],
    ],
    Charts: [
        ["Monthly trend", "Show line chart for bills by month"], ["Monthly amounts", "Show monthly gross and net bill amount"],
        ["Month + status", "Show monthly bills by bill status as a line chart"], ["Status share", "Show bills by bill status as a pie chart"],
        ["District bars", "Show district-wise bill count as a bar chart"], ["Unpaid by district", "Show unpaid bills by district as a pie chart"],
        ["Unpaid trend", "Show line chart for unpaid bills by month"], ["Scheme share", "Show scheme wise gross amount as a pie chart"],
        ["Fund type bars", "Show fund type wise bill count as a bar chart"],
    ],
});