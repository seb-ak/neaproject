import { clearTabs } from "./main.js";
import { logError, vec3, Quad, loadImage, isTextInput } from "./utils.js";

export class UiController {

    constructor(main) {

        this.main = main;
        
        this.activeScreen = undefined;
        this.lastScreen = undefined;
        
        this.screens = [];
        this.gameScreen = undefined;
        this.pauseMenuScreen = undefined;

        this.createScreens();

        this.inputMode = "mouse";

        this.mouse = {
            x: 0,
            y: 0,
            down: false
        }

        this.topTextVisible = false;
        this.bottomTextVisible = false;

        this.gameWindow = document.getElementById("gameCanvas");

        this.gameWindow.addEventListener("mousemove", (event) => { this.mouseMove(event) });
        this.gameWindow.addEventListener("touchmove", (event) => { this.mouseMove(event); this.mouseDown(event); }, {passive:false});

        this.gameWindow.addEventListener("mousedown", (event) => { this.mouseDown(event); });
        this.gameWindow.addEventListener("touchstart", (event) => { this.mouseMove(event); this.mouseDown(event); }, {passive:false});

        this.gameWindow.addEventListener("mouseup", (event) => { this.mouseUp(event); });
        this.gameWindow.addEventListener("touchend", (event) => { this.mouseUp(event); }, {passive:false});
        
        this.gameWindow.addEventListener("mouseenter", (event) => { this.mouseMove(event) });
        this.gameWindow.addEventListener("mouseleave", (event) => { this.mouseMove(event); this.mouseUp(event); });

        document.addEventListener("keydown", (event) => { this.keyDown(event); });

    }

    keyDown(event) {
        if (isTextInput(event.target)) return;
        
        // random colours //
        // if (event.code === "KeyC") {
        //     this.main.settings.colours[7] = {
        //         dark: {r:Math.random()*255, g:Math.random()*255, b:Math.random()*255}, 
        //         light: {r:Math.random()*255, g:Math.random()*255, b:Math.random()*255}
        //     }
        //     console.log(this.main.settings.colours[7])
        //     this.main.settings.colourScheme = 7

        //     this.main.saveSettings();
        // }
        // if (event.code === "KeyV") {
        //     const differ = 200
        //     const colour = {r:Math.random()*255, g:Math.random()*255, b:Math.random()*255}
        //     this.main.settings.colours[7] = {
        //         dark: colour, 
        //         light: {r:colour.r + (Math.random()-0.5)*differ, g:colour.g + (Math.random()-0.5)*differ, b:colour.b + (Math.random()-0.5)*differ}
        //     }
        //     console.log(this.main.settings.colours[7])
        //     this.main.settings.colourScheme = 7

        //     this.main.saveSettings();
        // }
        // random colours //

        if (event.code === "Escape" && this.activeScreen.backAction != undefined) {
            this.activeScreen.backAction();
        }

        this.inputMode = "keyboard";

        let selectedElement = undefined;
        for (const e of this.activeScreen.elements) {
            if (!e.selected) continue;
            selectedElement = e;
            break;
        }

        if (selectedElement === undefined) {
            for (const e of this.activeScreen.elements) {
                if (e.type == "none") continue;
                e.selected = true;
                return;
            }
            return;
        }

        const direction = {
            "KeyW": "up",
            "KeyS": "down",
            "KeyA": "left",
            "KeyD": "right",
            "ArrowUp": "up",
            "ArrowDown": "down",
            "ArrowLeft": "left",
            "ArrowRight": "right",
        }[event.code];

        if (direction != undefined && selectedElement.nextElement[direction] != undefined) {
            selectedElement.nextElement[direction].selected = true;
            selectedElement.selected = false;
        }

        const pressButton = event.code === "Enter" || event.code === "Space";
        if (pressButton && selectedElement.action != undefined) {
            selectedElement.action();
            this.keyDown({code: undefined});
        }



    }

    mouseMove(event) {
        if (!event.touches) {
            this.mouse.x = event.offsetX;
            this.mouse.y = event.offsetY;
        } else {
            const touch = event.touches[0] || event.changedTouches?.[0];
            if (!touch) return;
            const rect = this.gameWindow.getBoundingClientRect();
            this.mouse.x = touch.clientX - rect.left;
            this.mouse.y = touch.clientY - rect.top;
        }

        const rect = this.gameWindow.getBoundingClientRect();
        this.mouse.x = this.mouse.x * (this.gameWindow.width / rect.width);
        this.mouse.y = this.mouse.y * (this.gameWindow.height / rect.height);
    }

    mouseDown(event) { this.mouse.down = true; this.mouse.isFirstEvent = true; }

    mouseUp(event) { this.mouse.down = false; this.mouse.isFirstEvent = false; }


    createScreens() {

        // define screens
        const mainMenuScreen = new UiScreen(this, "Main Menu");
        const settingsScreen = new UiScreen(this, "Settings");
        const pauseMenuScreen = new UiScreen(this, "Pause Menu");
        const areYouSureScreen = new UiScreen(this, "Are you sure?");
        const gameScreen = new UiScreen(this, "Game");
        const deathScreen = new UiScreen(this, "Death");
        const endScreen = new UiScreen(this, "End");
        
        this.gameScreen = gameScreen;
        this.pauseMenuScreen = pauseMenuScreen
        this.deathScreen = deathScreen;
        this.endScreen = endScreen;

        this.activeScreen = mainMenuScreen;

        // main menu
            const mainMenuTitle = new UiElement(mainMenuScreen, "Game Name", 3,0, 6,1);

            const startGameButton = new UiButton(mainMenuScreen, "Start Game", 1,2, 6,1);
            startGameButton.action = () => { this.goToScreen(gameScreen); }

            const settingsButton = new UiButton(mainMenuScreen, "Settings", 1,4, 6,1);
            settingsButton.action = () => { this.goToScreen(settingsScreen); }

            const exitButton = new UiButton(mainMenuScreen, "Exit", 1,6, 6,1);
            exitButton.action = () => { window.location.reload(); /*close();*/ }

            startGameButton.nextElement = {
                down: settingsButton
            };

            settingsButton.nextElement = {
                up: startGameButton,
                down: exitButton
            };

            exitButton.nextElement = {
                up: settingsButton
            };


            mainMenuScreen.backAction = () => { this.goToScreen(gameScreen); }

        // settings menu
            const settingsTitle = new UiElement(settingsScreen, "Settings", 3,0, 6,1);


            const dithering = new UiButton(settingsScreen, `Dithering ${this.main.settings.dithering ? "on" : "off"}`, 1,2, 6,1);
            dithering.action = () => {
                this.main.settings.dithering = !this.main.settings.dithering;
                dithering.text = `Dithering ${this.main.settings.dithering ? "on" : "off"}`;

                this.main.saveSettings();
            }

            const colourScheme = new UiButton(settingsScreen, `Colour ${this.main.settings.colourScheme}`, 1,4, 6,1);
            colourScheme.action = () => {
                this.main.settings.colourScheme = (this.main.settings.colourScheme + 1) % this.main.colours.length;
                colourScheme.text = `Colour ${this.main.settings.colourScheme}`;
            
                this.main.saveSettings();
            }

            const performance = new UiButton(settingsScreen, `3d ${this.main.settings.performance ? "off" : "on"}`, 1,6, 6,1);
            performance.action = () => {
                this.main.settings.performance = !this.main.settings.performance;
                performance.text = `3d ${this.main.settings.performance ? "off" : "on"}`;
            
                this.main.saveSettings();
            }



            const backButton = new UiButton(settingsScreen, "Back", 8,8, 4,1);
            backButton.action = () => { this.goBackAScreen(); }



            dithering.nextElement = {
                down: colourScheme,
                right: backButton,
            }
            
            colourScheme.nextElement = {
                up: dithering,
                right: backButton,
                down: performance,
            }

            performance.nextElement = {
                up: colourScheme,
                right: backButton,
                down: backButton,
            }

            backButton.nextElement = {
                up: performance,
                left: dithering,
            }





            settingsScreen.backAction = () => { this.goBackAScreen(); }

        // pause menu
            const pauseTitle = new UiElement(pauseMenuScreen, "Game Paused", 2.5,0, 7,1);

            const resumeButton = new UiButton(pauseMenuScreen, "Resume", 3,2, 6,2);
            resumeButton.action = () => {
                if (feedback_tab.classList.contains('tabActive')) {
                    clearTabs();
                    hints.classList.toggle('hidden', false);
                    hints_tab.classList.toggle('tabActive', true);
                }
                this.goToScreen(gameScreen);
            }

            const pauseSettingsButton = new UiButton(pauseMenuScreen, "Settings", 3,5, 6,1);
            pauseSettingsButton.action = () => { this.goToScreen(settingsScreen); }

            const mainMenuButton = new UiButton(pauseMenuScreen, "Exit", 3,7, 6,1);
            mainMenuButton.action = () => { this.goToScreen(areYouSureScreen); };

            resumeButton.nextElement = {
                down: pauseSettingsButton
            }

            pauseSettingsButton.nextElement = {
                up: resumeButton,
                down: mainMenuButton,
            }

            mainMenuButton.nextElement = {
                up: pauseSettingsButton
            }

            pauseMenuScreen.backAction = () => { this.goToScreen(gameScreen); }

        // are you sure screen
            const areYouSureTitle = new UiElement(areYouSureScreen, "Are you sure?", 2.5,0, 7,1);
            const areYouSureSubtitleLine1 = new UiElement(areYouSureScreen, "you will lose all", 2.5,2, 7,1);
            const areYouSureSubtitleLine2 = new UiElement(areYouSureScreen, "of your progress!", 2.5,3, 7,1);

            const areYouSureBackButton = new UiButton(areYouSureScreen, "Back", 8,7, 3,1);
            areYouSureBackButton.action = () => { this.goBackAScreen(); }

            const areYouSureYes = new UiButton(areYouSureScreen, "Yes", 2,7, 3,1)
            areYouSureYes.action = () => { window.location.reload(); }

            
            areYouSureYes.nextElement = {
                right: areYouSureBackButton
            }

            areYouSureBackButton.nextElement = {
                left: areYouSureYes
            }

        // game screen
            // const healthBar = new UiElement(gameScreen, "Health", 0.3,0.3, 4,1);

            this.topText = new UiElement(gameScreen, "", 0.5,0.1, 11, 0.7);
            this.topText.borderBrightness = 1//0.5;
            this.topText.textOffsetX = 0.1
            this.topText.textOffsetY = 6
            this.topText.textSize = 0.4;
            this.topText.topText = true;

            this.bottomText = new UiElement(gameScreen, "", 3.5,7.9, 5,0.7);
            this.bottomText.borderBrightness = 0.45;
            this.bottomText.textSize = 0.5;
            this.bottomText.textOffsetY = 5
            this.bottomText.bottomText = true;

            gameScreen.backAction = () => { this.goToScreen(pauseMenuScreen); }

        // death screen
            const youDied = new UiElement(deathScreen, "You Died", 3,2, 6,2);
            
            youDied.backAction = () => {this.goToScreen(pauseMenuScreen); }


        // end screen
            const youWon = new UiElement(endScreen, "Boss Defeated!", 1,1, 7,1);
            const line1 = new UiElement(endScreen, "Boss Defeated!", 1,2, 7,1);
            const line2 = new UiElement(endScreen, "Boss Defeated!", 1,3, 7,1);

            const playAgain = new UiButton(endScreen, "Play Again?", 3,5, 6,2);
            playAgain.action = () => { this.goToScreen(areYouSureScreen); };

    
    }

    goToScreen(screen) {
        this.lastScreen = this.activeScreen;
        this.activeScreen = screen;
    }

    goBackAScreen() {
        [this.activeScreen, this.lastScreen] = [this.lastScreen, this.activeScreen]
    }

    tick(deltaTime) {
        this.deltaTime = deltaTime

        const paused = this.activeScreen != this.gameScreen;

        if (!document.hasFocus() && !paused) {
            this.goToScreen(this.pauseMenuScreen)
        }

        this.inputMode = this.activeScreen.tick(this.mouse, this.keyboard, this.inputMode);

    }

    draw(ctx, deltaTime) {

        const paused = this.activeScreen != this.gameScreen;

        if (paused) {
            ctx.fillStyle = "#000";
            ctx.globalAlpha = 0.5;
            ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
            ctx.globalAlpha = 1.0;
        }

        const colour = {dark:{r:0,g:0,b:0},light:{r:255,g:255,b:255}}

        this.activeScreen.draw(ctx, colour, this.topTextVisible, this.bottomTextVisible, this.deltaTime);

    }

}

class UiScreen {

    constructor(parent, name, gridSize = 32) {

        parent.screens.push(this);

        this.elements = []
        this.gridSize = gridSize;

        this.backAction = undefined;

        this.name = name

    }

    draw(ctx, colour, topTextVisible, bottomTextVisible, deltaTime) {

        for (const e of this.elements) {
            if (e.topText && !topTextVisible) continue;
            if (e.bottomText && !bottomTextVisible) continue;

            if (e.topText || e.bottomText) {
                e.time += 0.4 * deltaTime * 60
                e.borderBrightness = 0.5 + 0.5*Math.sin(e.time)
            }

            e.draw(ctx, this.gridSize, colour);
        }
    }

    getElement(x, y) {

        x = Math.floor(x / this.gridSize);
        y = Math.floor(y / this.gridSize);

        const hovered = [];

        for (const e of this.elements) {
            if (x >= e.x &&
                x < e.x + e.width &&
                y >= e.y &&
                y < e.y + e.height
            ) {
                hovered.push(e)
            }
        }

        return hovered;

    }

    tick(mouse, keyboard, inputMode) {

        const hovered = this.getElement(mouse.x, mouse.y)
        if (hovered.length === 0) mouse.isFirstEvent = false;

        if (inputMode === "keyboard" && hovered.length > 0) {
            inputMode = "mouse";
            for (const e of this.elements) {
                e.selected = false;
                e.hovered = false;
            }
        }

        for (const e of this.elements) {

            if (hovered.includes(e)) {
                e.hovered = true;
                if (mouse.down && mouse.isFirstEvent) e.selected = true;
                if (e.selected && !mouse.down) {
                    if (e.action != undefined) e.action();
                    mouse.isFirstEvent = false;
                    e.hovered = false;
                    e.selected = false;
                }
            }
            else if (inputMode === "mouse") {
                e.hovered = false;
                e.selected = false;
            }

            // if (e.topText) {
            //     const maxTime = 60
            //     const height = 2
            //     e.y = -Math.min(1, -(1/maxTime)*topTextTime*topTextTime) * height - 1
            //     console.log("top text", e.y)
            // }

            // if (e.bottomText) {
            //     const maxTime = 10
            //     const height = 2
            //     e.y = Math.min(1, -(1/maxTime)*bottomTextTime*bottomTextTime) * height + 10
            //     console.log("bottom text", e.y)
            // }

        }

        return inputMode;
    }

}

class UiElement {

    constructor(parent, text, x, y, width, height) {
        
        parent.elements.push(this);

        this.text = text;

        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        
        this.hovered = false;
        this.selected = false;

        this.action = undefined;

        this.type = "none";

        this.nextElement = {
            up: undefined,
            down: undefined,
            left: undefined,
            right: undefined
        }

        this.action = undefined;

        this.borderWidth = 2;
        this.borderBrightness = 0;

        this.backgroundBrightness = 0;

        this.textSize = 1.0;
        this.textBrightness = 1.0;

        this.textOffsetX = 0;
        this.textOffsetY = 0;

        this.time = 0;
    } 

    draw(ctx, gridSize, colour) {

        const borderWidth = this.borderWidth 
            * ((this.selected && this.type != "none") ? 2 : 1) 
            * ((this.hovered && this.type != "none") ? 2 : 1);
        const borderBrightness = this.borderBrightness * (((this.hovered || this.selected) && this.type != "none") ? 1.5 : 1);

        const backgroundBrightness = this.backgroundBrightness 
            * ((this.hovered && this.type != "none") ? 2 : 1);

        const textSize = this.textSize;
        const textBrightness = this.textBrightness;

        const x = this.x * gridSize;
        const y = this.y * gridSize;
        const width = this.width * gridSize;
        const height = this.height * gridSize;


        const borderColor =     `rgba(${colour.light.r * borderBrightness},        ${colour.light.g * borderBrightness},      ${colour.light.b * borderBrightness},      1)`;
        const backgroundColor = `rgba(${colour.dark.r * backgroundBrightness},    ${colour.dark.g * backgroundBrightness},  ${colour.dark.b * backgroundBrightness},  1)`;
        const textColor =       `rgba(${colour.light.r * textBrightness},          ${colour.light.g * textBrightness},        ${colour.light.b * textBrightness},        1)`;

        ctx.lineCap = "butt";
        ctx.lineJoin = "butt";
        ctx.lineWidth = borderWidth;

        ctx.strokeStyle = borderColor;
        ctx.fillStyle = backgroundColor;

        ctx.fillRect(x, y, width, height);
        if (borderWidth > 0) {
            ctx.strokeRect(x+Math.floor(borderWidth/2), y+Math.floor(borderWidth/2), width-borderWidth, height-borderWidth);
        }

        ctx.font = `${textSize * gridSize}px Arial`;
        ctx.fillStyle = textColor;
        ctx.fillText(this.text, x + borderWidth*2 + this.textOffsetX, y + textSize * gridSize - borderWidth*2 + this.textOffsetY);

    }

}

class UiButton extends UiElement {

    constructor(parent, text, x, y, width, height) {
        super(parent, text, x, y, width, height)

        this.type = "button"
        
        this.borderWidth = 2;
        this.borderBrightness = 0.5;

        this.backgroundBrightness = 0.05;

        this.textSize = 1.0;
        this.textBrightness = 1.0;
    }

}