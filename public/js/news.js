// Made-up news stories shown as a short slideshow before each Macro world event.
// Everything here is fictional (no real people or outlets) — it's there to make the scenario feel real.
//   tag:      the little label above the headline
//   headline / dek: front page
//   body:     two short paragraphs for the "story" slide
//   quote:    { text, who } — a made-up person, described only by their job
//   markets:  one line on how markets reacted

export const OUTLET = "NorthStar News";

export const NEWS = {
  "rate-hike": {
    tag: "Breaking · Economy",
    headline: "Central bank raises interest rates to fight stubborn inflation",
    dek: "Borrowing costs climb to their highest level in years as prices keep rising.",
    body: [
      "The central bank surprised some investors this morning by raising its main interest rate, saying inflation is \"still far too high\".",
      "Mortgages, car loans and business loans are all expected to get more expensive. Economists say more rises could follow if prices don't cool.",
    ],
    quote: { text: "We will do what it takes to bring inflation back to target, even if growth slows.", who: "Central bank governor" },
    markets: "Bond yields jumped and tech shares fell as investors priced in higher rates.",
  },
  "rate-cut": {
    tag: "Breaking · Economy",
    headline: "Central bank cuts rates to give the economy a boost",
    dek: "Cheaper borrowing is meant to get people and businesses spending again.",
    body: [
      "With inflation back under control, the central bank lowered its main interest rate for the first time in over a year.",
      "Lower rates make loans cheaper and savings accounts pay less, which usually encourages spending and investment.",
    ],
    quote: { text: "The economy needs support, and inflation is no longer the main risk.", who: "Central bank governor" },
    markets: "Shares rallied, led by growth and tech companies, as bond yields dropped.",
  },
  "soft-landing": {
    tag: "Economy",
    headline: "Inflation falls without a recession: economists call it a 'soft landing'",
    dek: "Prices are cooling, jobs are holding up and growth is still positive.",
    body: [
      "New figures show inflation dropping back towards target while unemployment stays low — an outcome many experts thought was unlikely.",
      "Investors now expect interest rates to ease gently over the next year, without the pain of a downturn.",
    ],
    quote: { text: "This is the best-case scenario we were hoping for.", who: "Chief economist at a large bank" },
    markets: "Stock markets hit record highs as fear of a recession faded.",
  },
  "strong-dollar": {
    tag: "Markets · Currencies",
    headline: "US dollar surges to multi-year high against world currencies",
    dek: "American goods get pricier abroad, and overseas sales shrink when turned back into dollars.",
    body: [
      "The dollar has climbed sharply this month as investors around the world rush to buy US assets.",
      "Big US companies that earn a lot of money overseas are warning that their sales will look smaller once converted into dollars.",
    ],
    quote: { text: "Every euro and yen we earn is now worth fewer dollars. That hits our reported revenue.", who: "Finance chief at a US tech company" },
    markets: "Companies with large overseas sales underperformed the wider market.",
  },
  "recession": {
    tag: "Breaking · Economy",
    headline: "Economy officially enters recession as spending slumps",
    dek: "Two quarters of shrinking output confirm the downturn many had feared.",
    body: [
      "Official data shows the economy shrank again, meeting the common definition of a recession. Shoppers and businesses are cutting back.",
      "Companies are delaying new projects and some are freezing hiring. Experts expect the slowdown to last around two years.",
    ],
    quote: { text: "Customers are holding on to their money. Orders have dropped across the board.", who: "Boss of a large retailer" },
    markets: "Shares tumbled and investors moved money into safer assets like government bonds.",
  },
  "inflation": {
    tag: "Breaking · Economy",
    headline: "Inflation spikes to highest level in decades",
    dek: "Prices for food, energy and wages are all rising fast.",
    body: [
      "The cost of living jumped again this month, with prices rising much faster than most people's pay.",
      "Companies say their own costs — staff, parts and building new sites — are going up faster than they can raise prices.",
    ],
    quote: { text: "Everything costs more: the chips, the electricity, the engineers.", who: "Operations director at a tech firm" },
    markets: "Interest rate expectations rose and shares slipped on fears of squeezed profits.",
  },
  "stagflation": {
    tag: "Economy",
    headline: "'Stagflation' fears grow: prices up, growth stalls",
    dek: "Economists warn of the worst mix — high inflation and a weak economy at the same time.",
    body: [
      "Prices are still rising quickly even as the economy barely grows, leaving the central bank with no easy options.",
      "Cutting rates could make inflation worse, but raising them could tip the economy into recession.",
    ],
    quote: { text: "There's no good lever to pull. Every choice hurts someone.", who: "Former central bank official" },
    markets: "Both shares and bonds fell — a rare day with almost nowhere to hide.",
  },
  "market-crash": {
    tag: "Breaking · Markets",
    headline: "Stock market plunges in worst day since the financial crisis",
    dek: "Panic selling wipes trillions off share prices in a matter of hours.",
    body: [
      "Investors rushed to sell shares today in a wave of panic, sending major indexes down sharply.",
      "Nothing has changed inside most companies overnight — but investors now want a much bigger reward for taking the risk of owning shares.",
    ],
    quote: { text: "This is fear, not fundamentals. But fear changes prices.", who: "Fund manager at an investment firm" },
    markets: "Every major index closed deep in the red. Trading was briefly paused to calm things down.",
  },
  "tax-rise": {
    tag: "Politics · Tax",
    headline: "Government raises tax on company profits",
    dek: "Businesses will hand over a bigger share of their earnings from next year.",
    body: [
      "The finance minister announced a rise in corporation tax today to help pay for public services and reduce borrowing.",
      "Large companies will keep less of every dollar they earn, which means less cash for investors.",
    ],
    quote: { text: "Profitable companies can afford to contribute more.", who: "Finance minister" },
    markets: "Shares of highly profitable companies dipped after the announcement.",
  },
  "tax-cut": {
    tag: "Politics · Tax",
    headline: "Government slashes corporate tax rate",
    dek: "Companies will keep more of their profits under the new plan.",
    body: [
      "In a bid to attract investment, the government is cutting the tax rate on company profits starting next year.",
      "Supporters say firms will invest and hire more; critics say it will mainly boost shareholder payouts.",
    ],
    quote: { text: "We want this to be the best place in the world to build a business.", who: "Finance minister" },
    markets: "Shares rose across the board, with big profit-makers leading the gains.",
  },
  "tariffs": {
    tag: "Breaking · Trade",
    headline: "Trade war escalates as countries slap tariffs on each other's goods",
    dek: "New import taxes hit electronics, parts and raw materials.",
    body: [
      "Major economies announced new tariffs on each other's exports overnight, raising the price of imported goods.",
      "Tech companies that rely on parts made abroad face higher costs, and some overseas customers may buy elsewhere.",
    ],
    quote: { text: "Our supply chain crosses a dozen borders. Every tariff adds up.", who: "Supply chain head at a hardware maker" },
    markets: "Shares of companies with global supply chains fell the most.",
  },
  "regulation": {
    tag: "Politics · Tech",
    headline: "Regulators unveil tough new rules to rein in Big Tech",
    dek: "New antitrust laws could limit how fast the biggest companies can grow.",
    body: [
      "Lawmakers have approved sweeping rules that limit how large tech firms can use their size, data and app stores.",
      "Companies may have to open their platforms to rivals and could face big fines for breaking the rules.",
    ],
    quote: { text: "No company should be too big to compete with.", who: "Head of the competition regulator" },
    markets: "The largest tech shares slid as investors trimmed their long-term growth hopes.",
  },
  "ai-boom": {
    tag: "Technology",
    headline: "AI demand explodes as businesses race to adopt new tools",
    dek: "Companies are spending record amounts on AI software, chips and data centres.",
    body: [
      "Firms of every size are rushing to use AI, sending orders for AI products and cloud computing soaring.",
      "To keep up, tech giants are pouring billions into new data centres — boosting sales, but also spending.",
    ],
    quote: { text: "We can't build data centres fast enough to meet demand.", who: "Cloud boss at a major tech company" },
    markets: "AI-linked shares hit new highs, though some warn of a bubble.",
  },
  "supply-chain": {
    tag: "Breaking · Business",
    headline: "Global supply chains snarled as factories and ports shut down",
    dek: "Shortages of parts leave companies unable to make enough products.",
    body: [
      "A wave of factory closures and shipping delays has left companies short of the parts they need.",
      "Firms are paying more for what they can get and spending money to find new suppliers in other countries.",
    ],
    quote: { text: "We have orders we simply can't fill.", who: "Manufacturing chief at an electronics firm" },
    markets: "Shares of hardware makers fell on warnings of lower sales this year.",
  },
  "energy": {
    tag: "Breaking · Energy",
    headline: "Energy prices soar as oil and gas supplies tighten",
    dek: "Electricity bills spike for homes and businesses alike.",
    body: [
      "Oil, gas and electricity prices have shot up after supply problems in several major producing regions.",
      "Data centres use huge amounts of power, so tech companies face much bigger energy bills.",
    ],
    quote: { text: "Power is now one of our biggest costs.", who: "Data centre operator" },
    markets: "Energy shares rose while most other sectors fell on inflation worries.",
  },
  "conflict": {
    tag: "Breaking · World",
    headline: "Tensions between major powers spark global market jitters",
    dek: "Investors brace for disruption to trade, travel and supply chains.",
    body: [
      "A serious crisis between major economies has rattled markets and raised fears of a wider conflict.",
      "Companies are drawing up plans to move production and are bracing for weaker sales in affected regions.",
    ],
    quote: { text: "Uncertainty is the enemy of investment.", who: "Chief strategist at an asset manager" },
    markets: "Shares dropped worldwide and gold rose as investors looked for safety.",
  },
};
