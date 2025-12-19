import { WebGLRenderer } from 'three';

class VRButton {
    static createButton(renderer: WebGLRenderer): HTMLElement {
        const button = document.createElement('button');
        button.style.display = 'none';
        button.style.padding = '12px';
        button.style.border = '1px solid #fff';
        button.style.borderRadius = '4px';
        button.style.background = 'rgba(0,0,0,0.1)';
        button.style.color = '#fff';
        button.style.font = 'normal 13px sans-serif';
        button.style.opacity = '0.8';
        button.style.outline = 'none';
        button.style.zIndex = '999';
        button.style.cursor = 'pointer';
        button.textContent = 'ENTER VR';
        button.classList.add('vr-toggle-button');

        let currentSession: any = null;

        // Function to indicate whether WebXR is available
        const showEnterVR = () => {
            let sessionInit = { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking', 'layers'] };
            navigator.xr?.isSessionSupported('immersive-vr')
                .then((supported) => {
                    button.style.display = supported ? '' : 'none';
                    if (supported) {
                        button.textContent = 'ENTER VR';
                    }
                });
        };

        const onSessionStarted = (session: any) => {
            session.addEventListener('end', onSessionEnded);

            renderer.xr.setSession(session);
            button.textContent = 'EXIT VR';

            currentSession = session;
        };

        const onSessionEnded = () => {
            if (currentSession) {
                currentSession.removeEventListener('end', onSessionEnded);
                currentSession = null;
            }

            button.textContent = 'ENTER VR';
        };

        const onButtonClicked = () => {
            if (currentSession === null) {
                let sessionInit = { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking', 'layers'] };

                navigator.xr?.requestSession('immersive-vr', sessionInit)
                    .then(onSessionStarted);
            } else {
                currentSession.end();
            }
        };

        button.addEventListener('click', onButtonClicked);

        // Check if WebXR is supported
        if ('xr' in navigator) {
            showEnterVR();

            window.addEventListener('vrdisplaypresentchange', showEnterVR, false);
        } else {
            button.textContent = 'VR NOT SUPPORTED';
            button.style.display = 'none';
        }

        return button;
    }
}

export { VRButton };