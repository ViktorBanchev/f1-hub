import Parser from 'rss-parser';
import Article from '../models/Article.js';

type CustomItem = {
    'media:content'?: { $: { url: string } };
    'media:thumbnail'?: { $: { url: string } };
};

const parser = new Parser<Record<string, unknown>, CustomItem>({
    customFields: {
        item: ['media:content', 'media:thumbnail'],
    },
});

const FEEDS = [
    { url: 'https://www.motorsport.com/rss/f1/news/', category: 'F1 NEWS' },
    { url: 'https://www.autosport.com/rss/f1/news/', category: 'F1 NEWS' },
];

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1541447271487-09612b3f49f7?w=1200';

function extractImage(item: Parser.Item & CustomItem): string {
    if (item.enclosure?.url) return item.enclosure.url;
    if (item['media:content']?.$?.url) return item['media:content'].$.url;
    if (item['media:thumbnail']?.$?.url) return item['media:thumbnail'].$.url;

    const imgMatch = item.content?.match(/<img[^>]+src="([^">]+)"/);
    if (imgMatch?.[1]) return imgMatch[1];

    return FALLBACK_IMAGE;
}

export async function grabF1News() {
    const authorId = process.env.BOT_AUTHOR_ID;
    if (!authorId) {
        throw new Error('Missing BOT_AUTHOR_ID env variable');
    }

    let addedCount = 0;

    for (const feedSource of FEEDS) {
        try {
            const feed = await parser.parseURL(feedSource.url);

            for (const item of feed.items.slice(0, 5)) {
                if (!item.title || !item.link) continue;

                const exists = await Article.exists({
                    $or: [{ sourceUrl: item.link }, { title: item.title }],
                });
                if (exists) continue;

                const rawText = item.contentSnippet || item.content || item.title;
                const htmlContent = `<p>${rawText}</p><p><a href="${item.link}" target="_blank" rel="noopener noreferrer">Read original article</a></p>`;

                await Article.create({
                    title: item.title.trim(),
                    category: feedSource.category,
                    image: extractImage(item),
                    content: htmlContent,
                    author: authorId,
                    sourceUrl: item.link,
                });

                addedCount++;
            }
        } catch (err) {
            console.error(`Error parsing feed ${feedSource.url}:`, err);
        }
    }

    return { addedCount };
}
