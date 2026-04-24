import express from 'express';
import fs from 'fs';
import path from 'path';
import { __dirname } from '../util/path.util.js';
const router = express.Router();


const modulesPath = path.join(__dirname, 'src/modules');

fs.readdir(modulesPath, async (err, modules) => {

    if (err) {
        console.error('Error reading modules directory:', err);
        return;
    }

    for (const moduleName of modules) {
        const fileName = moduleName.charAt(moduleName.length - 1) === 's' ? moduleName.slice(0, -1) : moduleName;
        const routePath = path.join(modulesPath, moduleName, `${fileName}.routes.js`);


        if (fs.existsSync(routePath)) {
            try {
                const { default: moduleRouter } = await import(routePath);
                if (moduleRouter)
                    router.use(`/${moduleName}`, moduleRouter);
            } catch (importErr) {
                console.error(`Failed to import route for ${moduleName}:`, importErr);
            }
        }
    }

});

export default router;