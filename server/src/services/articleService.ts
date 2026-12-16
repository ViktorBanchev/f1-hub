import { Types, type HydratedDocument } from "mongoose";
import Article, { type IArticle } from "../models/Article.js";
import type { ArticlePayload, ArticleQueryOptions } from "../types/article.types.js";
import Comment from "../models/Comment.js";

export async function getAllArticles(options: ArticleQueryOptions) {
    let query = Article.find();

    if (options.sortBy) {
        const [field, order] = options.sortBy.split(' ');
        query = query.sort({ [field as string]: order === 'desc' ? -1 : 1 });
    } else {
        query = query.sort({ createdAt: -1 })
    }

    if (options.pageSize) {
        query = query.limit(parseInt(options.pageSize));
    }

    if (options.load && options.load.includes('author')) {
        query = query.populate('author', 'username email image')
    }

    if (options.where) {
        const [field, rawValue] = options.where.split('=');
        const cleanValue = rawValue?.replace(/"/g, '');
        query = query.where({ [field as string]: cleanValue })
    }

    return await query;
}

export async function createArticle(data: ArticlePayload & { author: Types.ObjectId }): Promise<HydratedDocument<IArticle>> {
    const article = await Article.create(data);
    return article;
}

export async function getArticle(articleId: string, options: ArticleQueryOptions) {
    let query = Article.findById(articleId);

    if (options.load && options.load.includes('author')) {
        query = query.populate('author', 'username email image')
    }

    return await query;
}

export async function deleteArticle(articleId: string, userId: string, userRole: string) {
    const article = await Article.findById(articleId);
    if (!article) {
        throw new Error("Article not found!");
    }

    const isAuthor = article.author.toString() === userId.toString();
    const isAdmin = userRole === 'admin';

    if (!isAuthor && !isAdmin) {
        throw new Error("Unauthorized!");
    }

    await Article.findByIdAndDelete(articleId);
}

export async function updateArticle(articleId: string, userId: string, userRole: string, articleData: ArticlePayload) {
    const article = await Article.findById(articleId);
    if (!article) {
        throw new Error("Article not found!");
    }

    const isAuthor = article.author.toString() === userId.toString();
    const isAdmin = userRole === 'admin';

    if (!isAuthor && !isAdmin) {
        throw new Error("Unauthorized!");
    }

    const updatedArticle = await Article.findByIdAndUpdate(
        articleId,
        articleData,
        { new: true, runValidator: true }
    );

    return updatedArticle;
}

export async function toggleLike(articleId: string, userId: string) {
    const article = await Article.findById(articleId);
    if (!article) {
        throw new Error("Article not found!");
    }

    const userObjectId = new Types.ObjectId(userId);
    const alreadyLiked = article.likedBy.some(id => id.equals(userObjectId));

    if (alreadyLiked) {
        article.likedBy = article.likedBy.filter(id => !id.equals(userObjectId));
    } else {
        article.likedBy.push(userObjectId);
    }

    await article.save();

    return {
        likedBy: article.likedBy,
        likesCount: article.likedBy.length,
        isLiked: !alreadyLiked,
    };
}

export async function getFeaturedArticle() {
    const recentArticles = await Article.find()
        .sort({ createdAt: -1 })
        .limit(30)
        .populate('author', 'username email image')
        .lean();

    if (recentArticles.length === 0) {
        return null;
    }

    const articleIds = recentArticles.map(a => a._id);

    // Провери дали в Comment модела полето се казва 'article' или 'articleId'
    const commentCounts = await Comment.aggregate([
        { $match: { article: { $in: articleIds } } },
        { $group: { _id: '$article', count: { $sum: 1 } } },
    ]);

    const commentsMap = new Map<string, number>(
        commentCounts.map(c => [c._id.toString(), c.count])
    );

    const now = Date.now();

    const scored = recentArticles.map(article => {
        const ageInHours = Math.max(
            0,
            (now - new Date(article.createdAt).getTime()) / (1000 * 60 * 60)
        );
        const likesCount = article.likedBy?.length || 0;
        const commentsCount = commentsMap.get(article._id.toString()) || 0;

        const score =
            (likesCount * 2 + commentsCount * 3 + 1) /
            Math.pow(ageInHours + 2, 1.5);

        return { ...article, likesCount, commentsCount, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored[0];
}
