const prisma = require("../datastore/db");

const createMultipleVedioLinks = async (req,res) => {
    const { video_links } = req.body;

    if(!video_links || video_links.length === 0){
        return res.status(400).json({ error: "Video links array is required" });
    } 

    try {

        const data = video_links.map((link) => ({ video_url: link }));

        const newVedioLinks = await prisma.youtube_links.createMany({
            data
        });
        res.json({
            message: "Video links created successfully",
            data: newVedioLinks,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error creating vedio links" });
    }
}

const createMainVedioLink = async (req,res) => {
    const { video_url } = req.body;
    
    if(!video_url){
        return res.status(400).json({ error: "Video URL is required" });
    }
    try{
        const getMainVedio = await prisma.youtube_links.findFirst({
            where: {
                main_url: "yes"
            }
        })

        console.log(getMainVedio);

        if(getMainVedio){
            return res.status(400).json({ 
                error: true,
                message: "Main video link already exists" 
            });
        }

        const newMainLink = await prisma.youtube_links.create({
            data: { 
                main_url: "yes", 
                video_url
             }
        });

        res.json({
            message: "Main video link created successfully",
            data: newMainLink
        });
    }catch(e){
        console.error(e);
        res.status(500).json({ error: "Error creating main video link" });
    }
}

const getAllVedioLinks = async (req, res) => {
    try{
    const links = await prisma.youtube_links.findMany({
        select: {
            video_id:true,
            video_url: true,
            main_url: true
        }
    });
    res.json({
        status: "success",
        data: links
    });
    }catch(error){
        console.error(error);
        res.status(500).json({ error: "Error fetching video links" });
    }
}

const deleteVideoLink = async (req,res) => {
    const { video_id } = req.params;
    
    if(!video_id){
        return res.status(400).json({ error: "Video ID is required" });
    }

    try{
        const deletedLink = await prisma.youtube_links.delete({
            where: {
                video_id
            }
        });
        res.json({
            status:"success",
            message: "Video link deleted successfully",
        });
    }catch(e){
        console.error(e);
        res.status(500).json({ 
            error: true, 
            message: "Error deleting video link" 
        });
    }
   
}

const updateVideoLink = async (req,res) => {
    const { video_id } = req.params;
    const { video_url } = req.body;
    
    if(!video_id ||!video_url){
        return res.status(400).json({ error: "Video ID and URL are required" });
    }

    try{
        const linkExists = await prisma.youtube_links.findFirst({
            where: {
                video_id
            }
        });
        
        if(!linkExists){
            return res.status(404).json({
                error: true,
                message: "Video link not found"
            });
        }
        const updatedLink = await prisma.youtube_links.update({
            where: {
                video_id
            },
            data: {
                video_url
            }
        });
        res.json({
            status: "success",
            message: "Video link updated successfully"
        });
    }catch(e){
        console.error(e);
        res.status(500).json({ error: "Error updating video link" });
    }  
}

module.exports = {
    createMultipleVedioLinks,
    createMainVedioLink,
    getAllVedioLinks,
    deleteVideoLink,
    updateVideoLink 
}