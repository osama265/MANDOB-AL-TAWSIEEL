import { GoogleGenAI, Type } from "@google/genai";
import type { OrderDetails } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const receiptSchema = {
  type: Type.OBJECT,
  properties: {
    customerName: {
      type: Type.STRING,
      description: "اسم الزبون"
    },
    phoneNumber: {
      type: Type.STRING,
      description: "رقم هاتف الزبون"
    },
    orderDescription: {
      type: Type.STRING,
      description: "وصف أو اسم الطلب"
    },
    address: {
      type: Type.STRING,
      description: "عنوان التوصيل الكامل"
    },
    price: {
      type: Type.STRING,
      description: "السعر الإجمالي للطلب مع العملة"
    }
  },
  required: ["customerName", "phoneNumber", "orderDescription", "address", "price"]
};

export async function analyzeReceipt(base64ImageData: string): Promise<OrderDetails> {
  let jsonText = '';
  try {
    const imagePart = {
      inlineData: {
        mimeType: 'image/jpeg',
        data: base64ImageData,
      },
    };

    const textPart = {
      text: `
      حلل صورة الوصل هذه واستخرج المعلومات التالية. إذا لم تتمكن من العثور على حقل، فاتركه سلسلة فارغة.
      - اسم الزبون
      - رقم الهاتف
      - اسم الطلب
      - العنوان
      - سعر الطلب
      `
    };

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: [imagePart, textPart] },
      config: {
        responseMimeType: "application/json",
        responseSchema: receiptSchema,
      },
    });

    jsonText = response.text;
    
    if (!jsonText || jsonText.trim() === '') {
        throw new Error("Empty response from API. Image may be unclear or contain no text.");
    }
    
    const cleanedJsonText = jsonText.replace(/```json\n?|```/g, "").trim();
    const parsedData = JSON.parse(cleanedJsonText);
    
    return parsedData as OrderDetails;

  } catch (error) {
    console.error("Error analyzing receipt with Gemini API:", error);

    if (error instanceof SyntaxError) {
      console.error("Failed to parse JSON response:", jsonText);
      throw new Error("لم نتمكن من قراءة البيانات من الصورة. يرجى المحاولة مرة أخرى بصورة أوضح وإضاءة أفضل.");
    }
    
    if (error instanceof Error && error.message.includes("Empty response")) {
        throw new Error("لم يتم العثور على نص في الصورة. يرجى التأكد من أن الوصل واضح وذو إضاءة جيدة.");
    }

    // Generic fallback for other API or network errors
    throw new Error("حدث خطأ أثناء تحليل الوصل. يرجى التحقق من اتصالك بالإنترنت والمحاولة مرة أخرى.");
  }
}


export interface PaymentVerificationResult {
    isRecipientCorrect: boolean;
    isAmountCorrect: boolean;
    isDateCorrect: boolean;
    isStatusSuccess: boolean;
    transactionId?: string;
    failureReason?: string;
}

const paymentVerificationSchema = {
  type: Type.OBJECT,
  properties: {
    isRecipientCorrect: {
      type: Type.BOOLEAN,
      description: "هل تم تحويل المبلغ إلى الرقم 07700895638؟"
    },
    isAmountCorrect: {
      type: Type.BOOLEAN,
      description: "هل المبلغ المحول هو 5000 دينار عراقي؟"
    },
    isDateCorrect: {
      type: Type.BOOLEAN,
      description: "هل تاريخ العملية هو تاريخ اليوم؟"
    },
    isStatusSuccess: {
        type: Type.BOOLEAN,
        description: "هل الصورة لوصل مكتمل وناجح (مثلاً يحتوي على 'تم التحويل') وليست مجرد شاشة تأكيد؟"
    },
    transactionId: {
        type: Type.STRING,
        description: "رقم العملية أو الرقم المرجعي الفريد للتحويل. إذا لم يتم العثور عليه، يجب أن تكون القيمة سلسلة فارغة."
    },
    failureReason: {
      type: Type.STRING,
      description: "إذا فشلت أي من عمليات التحقق، قدم سببًا موجزًا وواضحًا باللغة العربية. مثال: 'المبلغ غير صحيح' أو 'تاريخ العملية قديم' أو 'هذه ليست صورة وصل دفع مكتمل'."
    }
  },
  required: ["isRecipientCorrect", "isAmountCorrect", "isDateCorrect", "isStatusSuccess"]
};


export async function analyzePaymentScreenshot(base64ImageData: string): Promise<PaymentVerificationResult> {
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

  try {
    const imagePart = {
      inlineData: {
        mimeType: 'image/jpeg',
        data: base64ImageData,
      },
    };

    const textPart = {
      text: `
      أنت نظام آلي فائق الدقة للتحقق من دفع الاشتراكات لتطبيق توصيل. مهمتك هي تحليل صورة وصل التحويل من "زين كاش" والتأكد من صحتها بشكل قطعي.
      تحقق من الشروط الخمسة التالية بدقة متناهية:
      1.  **رقم المستلم**: هل تم التحويل إلى الرقم **07700895638**؟ يجب أن يكون الرقم مطابقًا تمامًا.
      2.  **المبلغ**: هل المبلغ المحول هو **5000 دينار عراقي** بالضبط؟ (انتبه للعملة والأصفار، تجاهل الفواصل أو النقاط في الأرقام الكبيرة مثل ٥٬٠٠٠).
      3.  **التاريخ**: هل تاريخ العملية هو تاريخ اليوم؟ تاريخ اليوم هو: **${today}**.
      4.  **حالة العملية**: هل الصورة تؤكد أن التحويل **تم بنجاح واكتمل**؟ يجب أن تحتوي على عبارات مثل 'تم التحويل' أو 'عملية ناجحة'. **مهم جداً:** لا تقبل أبداً شاشة "تأكيد التحويل" التي تظهر *قبل* إتمام العملية. يجب أن يكون وصلاً لعملية **مكتملة**.
      5.  **رقم العملية**: استخرج **رقم العملية** أو **الرقم المرجعي الفريد** من الوصل. ابحث عن أي معرف فريد مثل 'رقم العملية'، 'ID'، 'رقم المرجع'. هذا الرقم ضروري لمنع إعادة استخدام الوصل. إذا لم تتمكن من العثور على أي رقم مميز، أرجع سلسلة فارغة لهذا الحقل.

      أرجع إجابتك بصيغة JSON فقط بناءً على المخطط المحدد. إذا كان أي شرط غير صحيح، أو إذا كانت الصورة لا تبدو كوصل دفع صالح ومكتمل، يجب أن يكون الحقل "failureReason" يحتوي على شرح واضح جداً للمشكلة باللغة العربية.
      `
    };

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts: [imagePart, textPart] },
      config: {
        responseMimeType: "application/json",
        responseSchema: paymentVerificationSchema,
      },
    });

    const jsonText = response.text.replace(/```json\n?|```/g, "").trim();
    const parsedData = JSON.parse(jsonText);
    
    return parsedData as PaymentVerificationResult;

  } catch (error) {
    console.error("Error analyzing payment screenshot with Gemini API:", error);
    throw new Error("حدث خطأ أثناء تحليل صورة الوصل. يرجى التأكد من أن الصورة واضحة والمحاولة مرة أخرى.");
  }
}