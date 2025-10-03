import ChatBox from "@/features/chatbox/ChatBox";
import { useParams } from "react-router-dom";

const ChatPage = () => {
  const { interviewId } = useParams();
  if (!interviewId) return <div>Invalid interview ID</div>;
  return <ChatBox interviewId={interviewId} />;
};

export default ChatPage;
