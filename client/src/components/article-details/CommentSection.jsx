import { startTransition, useContext, useMemo, useOptimistic, useRef, useState } from "react";
import useForm from "../../hooks/useForm.js";
import useRequest from "../../hooks/useRequest.js";
import UserContext from "../../contexts/UserContext.jsx";
import { v4 as uuid } from 'uuid';
import { toast } from "react-toastify";
import { MessageSquare, Send, User as UserIcon } from "lucide-react";

export default function CommentSection({ articleId }) {
    const { user, isAuthenticated } = useContext(UserContext);
    const [visibleCount, setVisibleCount] = useState(5);

    const formRef = useRef();
    const { request, data: comments, setData: setComments } = useRequest(`/comments/${articleId}`, [], { noAuth: true });

    const [optimisticComments, dispatchOptimisticComments] = useOptimistic(comments, (state, action) => {
        switch (action.type) {
            case 'ADD_COMMENT':
                return [action.payload, ...state];
            default:
                return state;
        }
    });

    const submitCommentHandler = async (values) => {
        const { comment } = values;

        if (!comment?.trim()) {
            return toast.error('Comment cannot be empty');
        }

        if (!isAuthenticated) {
            return toast.info('You must be logged in to post a comment');
        }

        const commentPayload = {
            content: comment.trim()
        };

        const optimisticComment = {
            _id: uuid(),
            content: comment.trim(),
            createdAt: new Date().toISOString(),
            author: {
                _id: user._id,
                username: user.username,
                image: user.image || null
            },
            optimistic: true
        };

        dispatchOptimisticComments({ type: 'ADD_COMMENT', payload: optimisticComment });
        resetForm();

        try {
            const result = await request(`/comments/${articleId}`, "POST", commentPayload);

            startTransition(() => {
                setComments(state => [result.data, ...state]);
            });
            resetForm();
        } catch {
            toast.error('Failed to post comment. Please try again later.');
        }
    };

    const {
        register,
        formAction,
        resetForm
    } = useForm(submitCommentHandler, {
        comment: '',
    });

    const renderedComments = useMemo(() => {
        if (!optimisticComments || optimisticComments.length === 0) return null;

        return optimisticComments.slice(0, visibleCount).map(com => {
            const timeSinceRaw = Date.now() - new Date(com.createdAt);
            const timeSinceMinutes = Math.floor(timeSinceRaw / 60000);
            const timeSinceHours = Math.floor(timeSinceMinutes / 60);
            const timeSinceDays = Math.floor(timeSinceHours / 24);

            let timeSince = 'Just now';
            if (timeSinceDays > 0) {
                timeSince = `${timeSinceDays}d ago`;
            } else if (timeSinceHours > 0) {
                timeSince = `${timeSinceHours}h ago`;
            } else if (timeSinceMinutes > 0) {
                timeSince = `${timeSinceMinutes}m ago`;
            }

            return (
                <div
                    key={com._id}
                    className={`flex gap-3.5 p-4 bg-gray-50/70 border border-gray-100 rounded-md transition-all duration-200 hover:border-gray-200 ${com.optimistic ? 'opacity-50' : 'opacity-100'
                        }`}
                >
                    {com.author?.image ? (
                        <img
                            src={com.author.image}
                            alt={com.author.username}
                            className="w-10 h-10 rounded-full bg-gray-200 object-cover shrink-0 border border-gray-200"
                        />
                    ) : (
                        <div className="w-10 h-10 rounded-full bg-[#15151e] text-white flex items-center justify-center text-xs font-black uppercase shrink-0">
                            {com.author?.username?.[0] || 'U'}
                        </div>
                    )}

                    <div className="flex-grow min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                            <div className="flex items-center gap-2">
                                <span className="font-bold text-sm text-[#15151e]">
                                    {com.author?.username}
                                </span>
                                <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wide">
                                    • {timeSince}
                                </span>
                            </div>
                            {com.optimistic && (
                                <span className="text-[10px] text-[#e10600] uppercase font-bold tracking-wider animate-pulse">
                                    Sending...
                                </span>
                            )}
                        </div>
                        <p className="text-sm text-gray-700 leading-relaxed break-words">
                            {com.content}
                        </p>
                    </div>
                </div>
            );
        });
    }, [optimisticComments, visibleCount]);

    return (
        <div className="mt-2">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-black uppercase italic tracking-tight flex items-center gap-2.5 text-[#15151e]">
                    <span className="w-1 h-5 bg-[#e10600] inline-block -skew-x-12"></span>
                    Discussion
                    <span className="bg-[#15151e] text-white text-[11px] px-2.5 py-0.5 rounded-sm not-italic font-bold">
                        {comments.length}
                    </span>
                </h3>
            </div>

            <form action={formAction} ref={formRef} className="flex gap-3.5 mb-8 items-start">
                {user?.image ? (
                    <img
                        src={user.image}
                        alt={user.username}
                        className="w-10 h-10 rounded-full object-cover border-2 border-[#e10600]/80 shrink-0 hidden sm:block"
                    />
                ) : (
                    <div className="w-10 h-10 rounded-full bg-[#15151e] text-gray-300 hidden sm:flex items-center justify-center shrink-0">
                        <UserIcon size={18} />
                    </div>
                )}

                <div className="flex-grow bg-white border border-gray-200 rounded-md overflow-hidden focus-within:border-[#15151e] focus-within:ring-1 focus-within:ring-[#15151e]/20 transition-all shadow-xs">
                    <textarea
                        rows="3"
                        placeholder={isAuthenticated ? "Join the paddock debate..." : "Log in to join the paddock debate..."}
                        {...register('comment')}
                        className="w-full p-3.5 text-sm text-[#15151e] placeholder-gray-400 bg-transparent outline-none resize-none block"
                    ></textarea>

                    <div className="flex items-center justify-between px-3.5 py-2.5 bg-gray-50 border-t border-gray-100">
                        <span className="text-[11px] text-gray-400 font-medium">
                            {isAuthenticated ? `Commenting as ${user?.username}` : 'Sign in required to post'}
                        </span>

                        <button
                            type="submit"
                            className="bg-[#e10600] hover:bg-red-700 text-white px-5 py-2 text-xs font-black uppercase italic tracking-wider transform -skew-x-12 transition-colors cursor-pointer"
                        >
                            <span className="flex items-center gap-1.5 skew-x-12">
                                <Send size={13} />
                                Post Comment
                            </span>
                        </button>
                    </div>
                </div>
            </form>

            {optimisticComments?.length > 0 ? (
                <div className="space-y-3.5">
                    {renderedComments}
                </div>
            ) : (
                <div className="text-center py-10 px-4 bg-gray-50/70 border border-dashed border-gray-200 rounded-md">
                    <MessageSquare size={22} className="mx-auto mb-2 text-gray-300" />
                    <p className="text-sm font-bold text-gray-500">No comments yet</p>
                    <p className="text-xs text-gray-400 mt-0.5">Be the first to share your take on this story.</p>
                </div>
            )}

            {optimisticComments?.length > visibleCount && (
                <div className="mt-6 flex justify-center">
                    <button
                        type="button"
                        onClick={() => setVisibleCount(prev => prev + 5)}
                        className="px-6 py-2.5 bg-white border border-gray-200 text-[#15151e] font-black uppercase italic text-xs tracking-wider transform -skew-x-12 hover:text-[#e10600] hover:border-[#e10600] transition-colors cursor-pointer"
                    >
                        <span className="block skew-x-12">
                            Load More ({optimisticComments.length - visibleCount})
                        </span>
                    </button>
                </div>
            )}
        </div>
    );
}
