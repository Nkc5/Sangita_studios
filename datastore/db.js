const {PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
    log : ['query'],
    
})

async function connectToDatabase() {
    try {
        
      await prisma.$connect();
      console.log('Database connected');
    } catch (error) {
      console.error('Error connecting to the database:', error);
    } finally {
      await prisma.$disconnect();
    }
  }
  
  connectToDatabase();

module.exports = prisma;