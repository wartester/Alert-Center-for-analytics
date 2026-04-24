from states import AgentState

def identify_negative_insights(state: AgentState) -> AgentState:
    insights = state['insights']
    dept = state['dept']
    # print("Identifying negative insights.")
    negative_insights_list = []
    retry_count = state['retry_count']
    # print("-"*100,"first")
    # print(retry_count)
    if len(insights)>0:
        # print("="*90)
        # print(f"retrying {retry_count}")
        try:
            i=1
            for ins in insights:
              if "negative" == ins.category.lower():
                negative_insights_list.append(ins)
              i+=1
              retry_count+=1

        except Exception as e:
            print(f"Error identifying negative insights: {e}")
    # print("-"*100)
    # print(retry_count)
    return {'negative_insights': negative_insights_list,"retry_count":retry_count}


