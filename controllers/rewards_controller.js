const prisma = require("../datastore/db.js");
const { encrypt } = require("../utils/cryptoUtil.js");

const submitMembershipForm = async (req, res) => {
    const  user_id  = req.user.user_id
    const { first_name, last_name,mobile_number,email, street, city, state, zipcode, country,address } = req.body;
  

    const existingUser = await prisma.user.findUnique({
      where: { user_id },
    });

    if (!existingUser) {
      return res.status(400).json({ message: 'User not found' });
    }

    const existingMembership = await prisma.membership.findUnique({
      where: { user_id },
    });
  
    if (existingMembership) {
      return res.status(400).json({ message: 'Membership form already submitted' });
    }
    try{
       
       let encryptEmail 

       if(email){
       encryptEmail = await encrypt(email);
       } else {
        encryptEmail = email
       }
   
       let encryptMobileNumber
       if(mobile_number){
       encryptMobileNumber = await encrypt(mobile_number);
       } else {
        encryptMobileNumber = mobile_number
       }
 
    await prisma.membership.create({
      data: {
        user_id,
        first_name,
        last_name,
        mobile_number: encryptMobileNumber,
        street,
        email: encryptEmail,
        address,
        city,
        state,
        zipcode,
        country,
      },
    });

    await prisma.reward.create({
      data: {
        user_id,
        points: 200,
        type: 'MAHARANI_MEMBERSHIP',
        description: 'Reward for Maharani Membership Program',
      },
    });
  
    await prisma.user.update({
      where: { user_id: user_id },
      data: {
        reward_points: { increment: 200 },
      },
    });
  
    res.status(200).json({ message: 'Membership form submitted and 200 points rewarded' });
    
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: error.message });
    }
  };


  const checkMembership = async(req, res) => {
    const user_id = req.user.user_id

    if(!user_id){
      return res.status(400).json({ message: 'User id is not found' });
    }
    try{
    const existingMembership = await prisma.membership.findUnique({
      where: { user_id },
    });

    if(existingMembership){
      return res.status(200).json({ 
        message: 'Membership form already submitted',
        isMember:true,
      });
    } else {
      return res.status(400).json({ 
        message: 'Membership form not submitted',
        isMember: false,
      });
    }
  }catch(error){
    console.error(error);
    res.status(500).json({ message: "server error" });
  }
  }



  module.exports = {
    submitMembershipForm,
    checkMembership
  };