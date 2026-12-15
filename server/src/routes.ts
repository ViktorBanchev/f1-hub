import { Router } from "express";
import articleController from "./controller/articleController.js";
import authController from "./controller/authController.js";
import commentController from "./controller/commentController.js";
import { grabF1News } from "./services/newsGrabberService.js";

const routes = Router();

routes.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
});

routes.get('/cron/grab-news', async (req, res) => {
    if (req.query.secret !== process.env.CRON_SECRET) {
        res.status(401).json({ message: 'Unauthorized' });
        return;
    }

    try {
        const result = await grabF1News();
        res.json({ ok: true, ...result });
    } catch (err) {
        res.status(500).json({ ok: false, error: (err as Error).message });
    }
});

routes.use('/articles', articleController);
routes.use('/auth', authController);
routes.use('/comments', commentController);

export default routes;
