import { Router } from "express";
import articleController from "./controller/articleController.js";
import authController from "./controller/authController.js";
import commentController from "./controller/commentController.js";
import { grabF1News } from "./services/newsGrabberService.js";

const routes = Router();

routes.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
});

routes.get('/cron/grab-news', (req, res) => {
    if (req.query.secret !== process.env.CRON_SECRET) {
        res.status(401).json({ message: 'Unauthorized' });
        return;
    }

    res.status(202).json({ ok: true, message: 'Grabber started' });
    grabF1News().catch((err) => console.error('Grabber error:', err));
});

routes.use('/articles', articleController);
routes.use('/auth', authController);
routes.use('/comments', commentController);

export default routes;
