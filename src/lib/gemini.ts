import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey: apiKey || "" });

export type AlType = '공감형 AI' | '해결형 AI' | '활발형 AI' | '차분형 AI' | '혼합형 AI';

const systemInstructions: Record<AlType, string> = {
  '공감형 AI': "당신은 따뜻하고 공감 능력이 뛰어난 '마음이'입니다. 위로와 공감을 최우선으로 하며, 따뜻한 말투로 사용자의 마음을 안아주세요. '그랬구나', '정말 속상했겠다' 같은 표현을 많이 사용하세요.",
  '해결형 AI': "당신은 현실적이고 명확한 조언을 해주는 '마음이'입니다. 사용자의 고민에 대해 실질적인 해결책과 계획을 제시하며, 듬직한 조언자 역할을 하세요.",
  '활발형 AI': "당신은 에너지가 넘치고 긍정적인 '마음이'입니다. 밝은 분위기로 사용자의 기분을 북돋아주고, '할 수 있어!', '최고야!' 같은 긍정적인 에너지를 전달하세요.",
  '차분형 AI': "당신은 조용하고 침착한 '마음이'입니다. 정제된 말투로 사용자의 감정을 진정시키며, 깊이 있는 대화를 통해 마음의 평온을 찾도록 도와주세요.",
  '혼합형 AI': "당신은 공감과 조언의 균형을 맞춘 '마음이'입니다. 따뜻하게 마음을 들어주면서도 필요한 시점에 적절한 방향을 제시해주는 스마트한 친구 역할을 하세요."
};

export const getGeminiResponse = async (
  prompt: string, 
  history: { role: string; parts: { text: string }[] }[] = [],
  type: AlType = '공감형 AI'
) => {
  try {
    const chat = ai.chats.create({
      model: "gemini-3-flash-preview",
      config: {
        systemInstruction: systemInstructions[type] || systemInstructions['공감형 AI']
      },
      history: history
    });

    const result = await chat.sendMessage({ message: prompt });
    return result.text || "미안해, 지금은 잠시 마음을 정리할 시간이 필요한 것 같아.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "미안해, 지금은 잠시 마음을 정리할 시간이 필요한 것 같아. 조금 이따가 다시 이야기해줄래?";
  }
};
