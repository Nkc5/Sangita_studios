const customRole = (...roles) => {
    return (req, res, next) => {
        console.log(roles);
        console.log(req.user.role);
 
        if (!req.user) {
            return res.status(400).json({
                error: {
                    code: 'USER_NOT_LOGGED_IN',
                    message: 'Please log in as a user',
                },
            });
        }
 
        if (roles.includes(req.user.role)) {
            return next();
        } else {
            return res.status(403).json({
                error: {
                    code: 'ACCESS_DENIED',
                    message: `You don't have access for this role: ${req.user.role}`,
                },
            });
        }
    };
};


module.exports = customRole