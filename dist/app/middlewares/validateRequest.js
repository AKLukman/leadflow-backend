"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const validateRequest = (schema) => async (req, res, next) => {
    try {
        const validatedData = await schema.parseAsync({
            body: req.body,
            query: req.query,
            params: req.params,
            cookies: req.cookies,
        });
        if (validatedData.body !== undefined) {
            req.body = validatedData.body;
        }
        if (validatedData.query !== undefined) {
            req.query = validatedData.query;
        }
        if (validatedData.params !== undefined) {
            req.params = validatedData.params;
        }
        if (validatedData.cookies !== undefined) {
            req.cookies = validatedData.cookies;
        }
        next();
    }
    catch (error) {
        next(error);
    }
};
exports.default = validateRequest;
//# sourceMappingURL=validateRequest.js.map