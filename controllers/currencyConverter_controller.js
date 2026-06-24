const CC = require("currency-converter-lt");
const axios = require('axios');
const converter = require('currency-exchanger-js');
const getSymbolFromCurrency = require('currency-symbol-map')


async function convertCurrency(req, res) {

    const {from, to, amount} = req.body;

  try {
    let currencyConverter = new CC({ from: from, to: to, amount: amount });

    const result = await currencyConverter.convert();
    console.log(`${amount} USD is equal to ${result} EUR`);

    return res.status(200).json({
      error: false,
      message: `${amount} ${from} is equal to ${result} ${to}`,
      amount:result
    });
  } catch (error) {
    console.error("Error converting currency:", error);
    return res.status(400).json({
        error: true,
        message: error.message,
      });
  }
}


const getCountryCode = async (req, res) => {

    const countryCodeToCurrency = {
        US: 'USD', // United States Dollar
        IN: 'INR', // Indian Rupee
        GB: 'GBP', // British Pound
        EU: 'EUR', // Euro
        JP: 'JPY', // Japanese Yen
        CN: 'CNY', // Chinese Yuan
        CA: 'CAD', // Canadian Dollar
        AU: 'AUD', // Australian Dollar
        CH: 'CHF', // Swiss Franc
        RU: 'RUB', // Russian Ruble
        BR: 'BRL', // Brazilian Real
        ZA: 'ZAR', // South African Rand
        SG: 'SGD', // Singapore Dollar
        AE: 'AED', // UAE Dirham
        SA: 'SAR', // Saudi Riyal
      };
      

    return res.status(200).json(countryCodeToCurrency)


}



// API endpoint for currency conversion
const convertRates =  async (req, res) => {
  const { from, to, amount } = req.body;

  if (!from || !to || !amount) {
      return res.status(400).json({ error: 'Missing required parameters.' });
  }

  try {

      const response = await axios.get(`https://api.exchangerate.host/convert?access_key=8cd5b3de5c2ee78e1fc17e70b946d4b9&from=${from}&to=${to}&amount=${amount}`)

      res.json(response.data);
  } catch (error) {
    console.log(error);
      res.status(500).json({ error: error.message });
  }
}


const currencyConvert = async (req, res) => {
  const { amount, from, to } = req.body;

  try {
    console.log("body", req.body);
    const result = await converter.convertOnDate(amount, from, to, new Date());
  
    const symbol = getSymbolFromCurrency(to);


    return res.status(200).json({
      error: true,
      message: "success",
      data: result,
      symbol: symbol,
    });
  } catch (error) {
    console.error("Error fetching rates:", error.message);
    return res.status(400).json({
      error: true,
      message: error.message,
    });
  }
};




module.exports = {convertCurrency, getCountryCode, convertRates, currencyConvert};
