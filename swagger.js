const swaggerAutoGen = require('swagger-autogen')();

const outputFile = './config/swagger_output.json'
const endpointsFiles = ['./router/routes']

swaggerAutoGen(outputFile, endpointsFiles)
