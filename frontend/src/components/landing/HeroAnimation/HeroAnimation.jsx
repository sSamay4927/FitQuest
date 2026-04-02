import React, { useEffect, useRef } from 'react';
import Engine from './retroEngine';
import './HeroAnimation.css';

const HeroAnimation = () => {
    const canvasRef = useRef(null);

    useEffect(() => {
        if (canvasRef.current) {
            Engine.init(canvasRef.current);
        }
        return () => {
            Engine.stop();
        };
    }, []);

    return (
        <div className="hero-animation-container">
            <canvas ref={canvasRef} width="400" height="290" className="hero-animation-canvas" />
            <div className="hero-animation-overlay"></div>
        </div>
    );
};

export default HeroAnimation;
