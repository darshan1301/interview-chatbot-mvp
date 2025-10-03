import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Send, Clock, MessageSquare } from "lucide-react";
import { useRecoilState } from "recoil";
import { messagesState } from "./interviewState";
import { BASE_API_URL } from "@/config";
import { type Message } from "./interviewState";

export default function ChatBoxUI({ interviewId }: { interviewId: string }) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useRecoilState(messagesState);
  const [loading, setLoading] = useState(false);

  // Mock data
  const status = "ONGOING";
  const timeLeft = 45;

  async function fetchMessages(id: string) {
    try {
      const res = await fetch(`${BASE_API_URL}/api/interview/messages/${id}`);
      const data = await res.json();
      setMessages(data);
      console.log(data);
    } catch (error) {
      console.error("Failed to fetch messages:", error);
    }
  }

  useEffect(() => {
    fetchMessages(interviewId);
  }, [interviewId]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
  };

  const handleSendMessage = async () => {
    const content = input.trim();
    if (!content) return;

    setLoading(true);

    try {
      const res = await fetch(`${BASE_API_URL}/api/interview/${interviewId}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: content, sender: "CANDIDATE" }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to send message");

      // ✅ Push candidate + bot messages separately
      setMessages((prev) => [...prev, data.candidateMessage, data.botMessage]);

      setInput("");
    } catch (err) {
      console.error("❌ Error sending message:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen w-full flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 p-2 sm:p-6 font-sans">
      <Card className="flex flex-col w-full h-full sm:h-[90vh] sm:max-w-2xl mx-auto shadow-2xl rounded-3xl border-0 bg-white overflow-hidden">
        {/* Enhanced Status Bar */}
        <div className="sticky top-0 z-10 bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-white/80 text-xs font-medium">
                Interview Status
              </span>
              <Badge
                className={`uppercase tracking-wide px-3 py-0.5 text-xs font-bold border-0 ${
                  status === "ONGOING"
                    ? "bg-green-400 text-green-900"
                    : status === "COMPLETED"
                    ? "bg-gray-300 text-gray-700"
                    : "bg-yellow-400 text-yellow-900"
                }`}>
                {status}
              </Badge>
            </div>
          </div>

          <div className="flex flex-col items-end">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="w-4 h-4 text-white/80" />
              <span className="text-xs text-white/80 font-medium">
                Time Remaining
              </span>
            </div>
            <span
              className={`text-lg font-bold mb-1 ${
                timeLeft < 15 ? "text-red-200" : "text-white"
              }`}>
              {formatTime(timeLeft)}
            </span>
            <div className="w-32 h-2 bg-white/20 rounded-full overflow-hidden">
              <Progress className="h-full" value={(timeLeft / 60) * 100} />
            </div>
          </div>
        </div>

        {/* Enhanced Messages Area */}
        {/* Enhanced Messages Area */}
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 bg-gradient-to-b from-gray-50 to-white">
          {!messages || messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400">
              <div className="w-24 h-24 bg-gradient-to-br from-indigo-100 to-purple-100 rounded-full flex items-center justify-center mb-4 shadow-lg">
                <MessageSquare className="w-12 h-12 text-indigo-400" />
              </div>
              <p className="text-sm font-semibold text-gray-600">
                No messages yet
              </p>
              <p className="text-xs mt-1 font-bold text-indigo-500">
                Send Start Message to begin your interview!
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isCandidate = msg.sender === "CANDIDATE";
              const formattedTime = msg.createdAt
                ? new Date(msg.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "";

              // ✅ Handle candidate (string) vs bot (object with text + difficulty/type)
              const botQuestion =
                !isCandidate && typeof msg.text === "object" ? msg.text : null;
              const displayText = botQuestion ? botQuestion.text : msg.text;

              return (
                <div
                  key={msg.id}
                  className={`flex ${
                    isCandidate ? "justify-end" : "justify-start"
                  } mb-4`}>
                  {/* Interviewer Avatar */}
                  {!isCandidate && (
                    <div className="flex-shrink-0 mr-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-md">
                        <span className="text-white font-bold text-sm">AI</span>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col max-w-[75%] sm:max-w-[70%]">
                    {!isCandidate && (
                      <span className="text-xs font-semibold text-indigo-600 mb-1 ml-1">
                        Interviewer
                      </span>
                    )}

                    <div
                      className={`px-4 py-3 rounded-2xl shadow-lg transition-all ${
                        isCandidate
                          ? "bg-gradient-to-br from-indigo-600 to-purple-600 text-white rounded-br-sm"
                          : "bg-white text-gray-800 border border-gray-200 rounded-tl-sm"
                      }`}>
                      {/* Main text */}
                      <p className="leading-relaxed break-words text-sm">
                        {displayText}
                      </p>

                      {/* ✅ Extra tags for BOT questions */}
                      {botQuestion && (
                        <div className="mt-2 flex gap-2 text-[11px] font-medium">
                          <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-700">
                            {botQuestion.difficulty.toUpperCase()}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-700">
                            {botQuestion.type}
                          </span>
                        </div>
                      )}

                      {/* Timestamp */}
                      {formattedTime && (
                        <span
                          className={`text-[10px] mt-1 block ${
                            isCandidate ? "text-indigo-200" : "text-gray-400"
                          } opacity-70`}>
                          {formattedTime}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Candidate Avatar */}
                  {isCandidate && (
                    <div className="flex-shrink-0 ml-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center shadow-md">
                        <span className="text-white font-bold text-sm">
                          You
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <Separator className="bg-gradient-to-r from-transparent via-gray-200 to-transparent" />

        {/* Enhanced Input Area */}
        <div className="flex items-center gap-3 p-4 sm:p-5 bg-white border-t border-gray-100">
          <Input
            type="text"
            className="flex-1 rounded-2xl border-2 border-gray-200 text-sm px-5 py-3 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:border-indigo-500 transition-all bg-gray-50 focus:bg-white"
            placeholder="Type your answer here..."
            value={input}
            onChange={handleInputChange}
            onKeyDown={(e) =>
              e.key === "Enter" && !loading && handleSendMessage()
            }
          />
          <Button
            onClick={handleSendMessage}
            disabled={!input.trim() || loading}
            className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-2xl px-6 py-3 shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed h-auto">
            {loading ? (
              <span className="text-sm">Sending...</span>
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
      </Card>
    </div>
  );
}
