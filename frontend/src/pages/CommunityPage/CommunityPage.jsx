/**
 * Community Page
 * Social feed, leaderboard, and profiles
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import PixelButton from '../../components/common/PixelButton/PixelButton';
import LoadingSpinner from '../../components/common/LoadingSpinner/LoadingSpinner';
import toast from 'react-hot-toast';
import './CommunityPage.css';

const CommunityPage = () => {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState('feed');
    const [posts, setPosts] = useState([]);
    const [leaderboard, setLeaderboard] = useState([]);
    const [leaderboardType, setLeaderboardType] = useState('xp');
    const [loading, setLoading] = useState(true);
    const [newPost, setNewPost] = useState('');

    useEffect(() => {
        if (activeTab === 'feed') {
            fetchFeed();
        } else if (activeTab === 'leaderboard') {
            fetchLeaderboard();
        }
    }, [activeTab, leaderboardType]);

    const fetchFeed = async () => {
        setLoading(true);
        try {
            const response = await api.get('/community/feed');
            setPosts(response.data.data.posts);
        } catch (error) {
            console.error('Failed to fetch feed:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchLeaderboard = async () => {
        setLoading(true);
        try {
            const response = await api.get(`/community/leaderboard?type=${leaderboardType}`);
            setLeaderboard(response.data.data.leaderboard);
        } catch (error) {
            console.error('Failed to fetch leaderboard:', error);
        } finally {
            setLoading(false);
        }
    };

    const createPost = async (e) => {
        e.preventDefault();
        if (!newPost.trim()) return;

        try {
            const response = await api.post('/community/posts', {
                content: newPost,
                type: 'custom',
            });
            setPosts([response.data.data.post, ...posts]);
            setNewPost('');
            toast.success('Post created!');
        } catch (error) {
            toast.error('Failed to create post');
        }
    };

    const likePost = async (postId) => {
        try {
            const response = await api.post(`/community/posts/${postId}/like`);
            setPosts(posts.map((p) =>
                p._id === postId
                    ? { ...p, isLiked: response.data.data.liked, likeCount: response.data.data.likeCount }
                    : p
            ));
        } catch (error) {
            toast.error('Failed to like post');
        }
    };

    const followUser = async (userId) => {
        try {
            const response = await api.post(`/community/users/${userId}/follow`);
            toast.success(response.data.message);
        } catch (error) {
            toast.error('Failed to follow user');
        }
    };

    const getPostTypeIcon = (type) => {
        switch (type) {
            case 'workout_complete': return '⚔️';
            case 'achievement': return '🏆';
            case 'milestone': return '🌟';
            case 'progress': return '📈';
            default: return '💬';
        }
    };

    const getRankEmoji = (rank) => {
        switch (rank) {
            case 1: return '👑';
            case 2: return '🥈';
            case 3: return '🥉';
            default: return `#${rank}`;
        }
    };

    return (
        <div className="community-page">
            <div className="container">
                <h1 className="community-title">🏰 Guild Hall</h1>

                {/* Tabs */}
                <div className="community-tabs">
                    <button
                        className={`tab-btn ${activeTab === 'feed' ? 'tab-btn--active' : ''}`}
                        onClick={() => setActiveTab('feed')}
                    >
                        📜 Feed
                    </button>
                    <button
                        className={`tab-btn ${activeTab === 'leaderboard' ? 'tab-btn--active' : ''}`}
                        onClick={() => setActiveTab('leaderboard')}
                    >
                        🏆 Leaderboard
                    </button>
                </div>

                {/* Create Post */}
                {activeTab === 'feed' && (
                    <motion.form
                        className="create-post pixel-card"
                        onSubmit={createPost}
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                    >
                        <div className="create-post__header">
                            <span className="create-post__avatar">
                                {user?.avatar ? (
                                    <img src={user.avatar} alt="" />
                                ) : (
                                    '🦸'
                                )}
                            </span>
                            <textarea
                                className="form-input create-post__input"
                                placeholder="Share your quest progress..."
                                value={newPost}
                                onChange={(e) => setNewPost(e.target.value)}
                                rows={2}
                            />
                        </div>
                        <div className="create-post__actions">
                            <PixelButton type="submit" variant="primary" size="small" disabled={!newPost.trim()}>
                                📝 Post
                            </PixelButton>
                        </div>
                    </motion.form>
                )}

                {loading ? (
                    <LoadingSpinner message="Loading..." />
                ) : (
                    <>
                        {/* Posts Feed */}
                        {activeTab === 'feed' && (
                            <div className="posts-feed">
                                {posts.length === 0 ? (
                                    <div className="feed-empty pixel-card">
                                        <span className="feed-empty__icon">📭</span>
                                        <p>No posts yet. Be the first to share!</p>
                                    </div>
                                ) : (
                                    posts.map((post, index) => (
                                        <motion.div
                                            key={post._id}
                                            className="post-card pixel-card"
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: index * 0.05 }}
                                        >
                                            <div className="post-header">
                                                <Link to={`/profile/${post.user._id}`} className="post-author">
                                                    <span className="post-author__avatar">
                                                        {post.user.avatar ? (
                                                            <img src={post.user.avatar} alt="" />
                                                        ) : (
                                                            '🦸'
                                                        )}
                                                    </span>
                                                    <div className="post-author__info">
                                                        <span className="post-author__name">{post.user.username}</span>
                                                        <span className="post-author__level">
                                                            LVL {post.user.retroProfile?.level || 1} {post.user.retroProfile?.characterClass || 'Hero'}
                                                        </span>
                                                    </div>
                                                </Link>
                                                <span className="post-type">{getPostTypeIcon(post.type)}</span>
                                            </div>

                                            <p className="post-content">{post.content}</p>

                                            {post.metadata?.xpEarned > 0 && (
                                                <div className="post-xp">+{post.metadata.xpEarned} XP</div>
                                            )}

                                            <div className="post-actions">
                                                <button
                                                    className={`post-action ${post.isLiked ? 'post-action--liked' : ''}`}
                                                    onClick={() => likePost(post._id)}
                                                >
                                                    ❤️ {post.likeCount || 0}
                                                </button>
                                                <button className="post-action">
                                                    💬 {post.commentCount || 0}
                                                </button>
                                                <span className="post-time">
                                                    {new Date(post.createdAt).toLocaleDateString()}
                                                </span>
                                            </div>
                                        </motion.div>
                                    ))
                                )}
                            </div>
                        )}

                        {/* Leaderboard */}
                        {activeTab === 'leaderboard' && (
                            <div className="leaderboard-section">
                                <div className="leaderboard-filters">
                                    {['xp', 'level', 'streak', 'workouts'].map((type) => (
                                        <PixelButton
                                            key={type}
                                            variant={leaderboardType === type ? 'primary' : 'ghost'}
                                            size="small"
                                            onClick={() => setLeaderboardType(type)}
                                        >
                                            {type.charAt(0).toUpperCase() + type.slice(1)}
                                        </PixelButton>
                                    ))}
                                </div>

                                <div className="leaderboard-list pixel-card">
                                    {leaderboard.map((entry, index) => (
                                        <motion.div
                                            key={entry.userId}
                                            className={`leaderboard-item ${entry.rank <= 3 ? 'leaderboard-item--top' : ''}`}
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: index * 0.03 }}
                                        >
                                            <span className="leaderboard-rank">{getRankEmoji(entry.rank)}</span>
                                            <span className="leaderboard-avatar">
                                                {entry.avatar ? <img src={entry.avatar} alt="" /> : '🦸'}
                                            </span>
                                            <div className="leaderboard-info">
                                                <span className="leaderboard-name">{entry.username}</span>
                                                <span className="leaderboard-class">
                                                    LVL {entry.level} {entry.characterClass}
                                                </span>
                                            </div>
                                            <div className="leaderboard-stat">
                                                {leaderboardType === 'xp' && <span>✨ {entry.xp.toLocaleString()} XP</span>}
                                                {leaderboardType === 'level' && <span>⭐ Level {entry.level}</span>}
                                                {leaderboardType === 'streak' && <span>🔥 {entry.streak} Days</span>}
                                                {leaderboardType === 'workouts' && <span>⚔️ {entry.workouts} Quests</span>}
                                            </div>
                                            {entry.userId !== user?._id && (
                                                <PixelButton
                                                    variant="ghost"
                                                    size="small"
                                                    onClick={() => followUser(entry.userId)}
                                                >
                                                    Follow
                                                </PixelButton>
                                            )}
                                        </motion.div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default CommunityPage;
