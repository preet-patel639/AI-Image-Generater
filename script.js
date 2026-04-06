
const OPENROUTER_API_KEY = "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";
const OPENROUTER_MODELS = [
    "openai/gpt-image-1",
    "gpt-image-1",
    "google/gemini-2.5-flash-image",
    "openrouter/auto"
];

const generateImageForm = document.querySelector(".my-form");
const formInput = document.getElementById("input-value");
const imageGallery = document.getElementById("images-gallery");
const submitButton = document.querySelector(".image-generate-btn");

let isFirstGeneration = true;

function downloadImage(imageUrl, prompt) {
    fetch(imageUrl)
        .then(response => response.blob())
        .then(blob => {
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = `ai-image-${prompt.replace(/\s+/g, '-').substring(0, 20)}.png`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        })
        .catch(error => {
            console.error('Download failed:', error);
            alert('Failed to download image.');
        });
}

async function fetchImages(prompt) {
    try {
        submitButton.disabled = true;
        submitButton.innerText = "Generating...";

        if (!OPENROUTER_API_KEY || OPENROUTER_API_KEY === "REPLACE_WITH_YOUR_OPENROUTER_KEY") {
            throw new Error("Add your OpenRouter API key in script.js first.");
        }

        let data = null;
        let imageUrl = "";
        let lastErrorMessage = "Unable to generate image.";

        for (const model of OPENROUTER_MODELS) {
            const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
                    "HTTP-Referer": window.location.origin,
                    "X-Title": "Simple AI Image Generator"
                },
                body: JSON.stringify({
                    model,
                    modalities: ["image"],
                    max_tokens: 32,
                    messages: [
                        {
                            role: "user",
                            content: prompt
                        }
                    ]
                })
            });

            data = await response.json();

            if (!response.ok) {
                lastErrorMessage =
                    data?.error?.message ||
                    data?.message ||
                    `Unable to generate image with ${model}.`;
                continue;
            }

            imageUrl =
                data?.choices?.[0]?.message?.images?.[0]?.image_url?.url ||
                data?.choices?.[0]?.message?.images?.[0]?.imageUrl?.url ||
                data?.choices?.[0]?.message?.image_url?.url ||
                data?.choices?.[0]?.message?.imageUrl?.url ||
                data?.data?.[0]?.url ||
                "";

            if (imageUrl) {
                break;
            }

            lastErrorMessage = `No image was returned by ${model}.`;
        }

        if (!imageUrl) {
            throw new Error(lastErrorMessage);
        }

        // Create new image item
        const imageItem = document.createElement("div");
        imageItem.className = "image-item";

        const img = document.createElement("img");
        img.className = "my-generated-image";
        img.alt = "AI Generated Image";

        const downloadBtn = document.createElement("button");
        downloadBtn.className = "download-btn";
        downloadBtn.innerText = "Download Image";
        downloadBtn.addEventListener("click", () => downloadImage(imageUrl, prompt));

        imageItem.appendChild(img);
        imageItem.appendChild(downloadBtn);
        imageGallery.appendChild(imageItem);

        img.onload = () => {
            // Image loaded successfully
        };

        img.onerror = () => {
            img.style.display = "none";
            const errorText = document.createElement("p");
            errorText.innerText = "Image was generated, but it could not be displayed.";
            imageItem.appendChild(errorText);
        };

        img.src = imageUrl;

        // Change button text after first generation
        if (isFirstGeneration) {
            submitButton.innerText = "Generate Next Image";
            isFirstGeneration = false;
        }

    } catch (error) {
        console.error("Error:", error);
        alert(`Error: ${error.message}`);
    } finally {
        submitButton.disabled = false;
        if (!isFirstGeneration) {
            submitButton.innerText = "Generate Next Image";
        } else {
            submitButton.innerText = "Generate Image";
        }
    }
}

generateImageForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const enteredText = formInput.value.trim();

    if (!enteredText) {
        alert("Please enter an image prompt.");
        return;
    }

    fetchImages(enteredText);
    formInput.value = ""; // Clear input after generation
});

